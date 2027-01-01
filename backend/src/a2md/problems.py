"""Request-local correlation and safe HTTP failures."""

import logging
from http import HTTPStatus
from uuid import uuid4

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel
from starlette.datastructures import MutableHeaders
from starlette.exceptions import HTTPException
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

logger = logging.getLogger("a2md.api")
REQUEST_ID = "X-Request-ID"
PROBLEM_JSON = "application/problem+json"


class Problem(BaseModel):
    type: str
    title: str
    status: int
    detail: str
    code: str
    request_id: str


_ERRORS = {
    401: ("unauthorized", "Valid authentication is required."),
    403: ("forbidden", "This request is not allowed."),
    429: ("rate_limited", "Please retry later."),
    404: ("not_found", "The requested resource was not found."),
    405: ("method_not_allowed", "This method is not allowed for the resource."),
    416: ("range_not_satisfiable", "The requested range is unavailable."),
    422: ("validation_error", "The request did not pass validation."),
    503: ("service_unavailable", "The service is temporarily unavailable."),
    500: ("internal_error", "The server could not complete the request."),
}


def problem(request: Request, status: int, headers: dict[str, str] | None = None) -> JSONResponse:
    try:
        title = HTTPStatus(status).phrase
    except ValueError:
        title = "HTTP Error"
    code, detail = _ERRORS.get(status, (f"http_{status}", title))
    body = Problem(
        type="about:blank",
        title=title,
        status=status,
        detail=detail,
        code=code,
        request_id=request.state.request_id,
    )
    return JSONResponse(body.model_dump(), status, headers, media_type=PROBLEM_JSON)


async def http_error(request: Request, exc: HTTPException) -> JSONResponse:
    headers = {
        key: value
        for key, value in (exc.headers or {}).items()
        if key.lower() in {"allow", "www-authenticate", "retry-after", "content-range"}
    }
    return problem(request, exc.status_code, headers)


async def validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    return problem(request, 422)


class RequestBoundary:
    """Keep per-request state local and avoid logging URLs or exception text."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request = Request(scope)
        request_id = uuid4().hex
        request.state.request_id = request_id
        started = False

        async def correlated_send(message: Message) -> None:
            nonlocal started
            if message["type"] == "http.response.start":
                started = True
                MutableHeaders(scope=message)[REQUEST_ID] = request_id
                MutableHeaders(scope=message)["Cache-Control"] = "no-store"
                status = message["status"]
                if status >= 400:
                    level = logging.ERROR if status >= 500 else logging.WARNING
                    logger.log(level, "request_id=%s status=%d", request_id, status)
            await send(message)

        try:
            await self.app(scope, receive, correlated_send)
        except Exception:
            if started:
                # HTTP cannot replace a response once its headers have gone out.
                logger.error("request_id=%s response interrupted", request_id)
                raise RuntimeError("Response interrupted") from None
            await problem(request, 500)(scope, receive, correlated_send)

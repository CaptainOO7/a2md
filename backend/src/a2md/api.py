"""Versioned HTTP boundary and native development launcher."""

from contextlib import asynccontextmanager
from threading import Lock
from typing import Literal

import uvicorn
from fastapi import APIRouter, FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException

from a2md.artifact_api import router as artifact_router
from a2md.config import Settings
from a2md.frontend import router as frontend_router
from a2md.identity import InvalidCredential
from a2md.operation_api import router as operation_router
from a2md.private_api import LoginWindow, database
from a2md.private_api import router as private_router
from a2md.problems import (
    PROBLEM_JSON,
    REQUEST_ID,
    Problem,
    RequestBoundary,
    http_error,
    problem,
    validation_error,
)

router = APIRouter(prefix="/api/v1")
_headers = {
    REQUEST_ID: {
        "description": "Server-generated correlation ID for this request.",
        "schema": {"type": "string", "pattern": "^[0-9a-f]{32}$"},
    }
}


class Liveness(BaseModel):
    status: Literal["ok"]


@router.get(
    "/health/live",
    operation_id="get_liveness",
    responses={
        200: {"headers": _headers},
        500: {
            "description": "Unexpected application failure",
            "headers": _headers,
            "content": {PROBLEM_JSON: {"schema": Problem.model_json_schema()}},
        },
    },
)
async def live() -> Liveness:
    """Check process liveness without probing readiness or dependencies.

    The API also answers HEAD with GET headers and no response body.
    """
    return Liveness(status="ok")


@router.head(
    "/health/live",
    operation_id="head_liveness",
    response_class=Response,
    responses={200: {"headers": _headers}},
)
async def head_live() -> Response:
    """Return the liveness headers without a response body."""
    return Response(
        headers={"Content-Length": str(len(Liveness(status="ok").model_dump_json()))},
        media_type="application/json",
    )


class Readiness(BaseModel):
    status: Literal["ready"]


@router.get(
    "/health/ready",
    operation_id="get_database_readiness",
    responses={
        200: {"headers": _headers},
        503: {
            "description": "Local database or initial schema unavailable",
            "headers": _headers,
            "content": {PROBLEM_JSON: {"schema": Problem.model_json_schema()}},
        },
    },
)
def ready(request: Request) -> Readiness:
    """Check workspace, artifact, identity and operation DB access at revision 0004."""
    if not database(request).ready():
        raise HTTPException(503)
    return Readiness(status="ready")


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        yield
    finally:
        if app.state.db is not None:
            app.state.db.close()
            app.state.db = None


def create_app(settings: Settings | None = None) -> FastAPI:
    app = FastAPI(
        title="a2md API",
        lifespan=lifespan,
        version="1.0.0-dev",
        description=(
            "All responses carry X-Request-ID. Routing errors (404, 405) and request "
            "validation failures (422) use the same application/problem+json shape "
            "as 500 errors. The request_id matches the response header."
        ),
        openapi_url=None,
        redirect_slashes=False,
    )
    app.state.settings = settings if settings is not None else Settings()
    app.state.logins = LoginWindow(app.state.settings.login_limit)
    app.state.db = None
    app.state.db_lock = Lock()
    app.add_middleware(RequestBoundary)
    app.add_exception_handler(HTTPException, http_error)
    app.add_exception_handler(RequestValidationError, validation_error)

    @app.exception_handler(InvalidCredential)
    async def unauthorized(request: Request, exc: InvalidCredential):
        return problem(request, 401, {"WWW-Authenticate": "Session"})

    @app.exception_handler(SQLAlchemyError)
    async def unavailable(request: Request, exc: SQLAlchemyError):
        return problem(request, 503)

    app.include_router(router)
    app.include_router(private_router)
    app.include_router(artifact_router)
    if app.state.settings.profile in {"development", "test"}:
        app.include_router(operation_router)
        app.include_router(frontend_router)
    return app


if __name__ == "__main__":
    config = Settings()
    uvicorn.run(
        create_app(config),
        host=config.http_host,
        port=config.http_port,
        access_log=False,
        proxy_headers=False,
    )

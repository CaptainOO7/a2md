"""Versioned HTTP boundary and native development launcher."""

from typing import Literal

import uvicorn
from fastapi import APIRouter, FastAPI
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel
from starlette.exceptions import HTTPException

from a2md.config import Settings
from a2md.problems import (
    PROBLEM_JSON,
    REQUEST_ID,
    Problem,
    RequestBoundary,
    http_error,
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

    FastAPI also answers HEAD with GET headers and no response body.
    """
    return Liveness(status="ok")


def create_app(settings: Settings | None = None) -> FastAPI:
    app = FastAPI(
        title="a2md API",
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
    app.add_middleware(RequestBoundary)
    app.add_exception_handler(HTTPException, http_error)
    app.add_exception_handler(RequestValidationError, validation_error)
    app.include_router(router)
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

"""Development-only admission and private operation status."""

from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict

from a2md.operations import Fixture, admit, status
from a2md.private_api import (
    CSRF,
    PREFIX,
    Trusted,
    database,
    headers,
    local_request,
    mutation,
    problems,
)

router = APIRouter(
    prefix=PREFIX,
    dependencies=[Depends(local_request)],
    responses=problems(401, 403, 422, 500, 503),
)


class Submission(BaseModel):
    model_config = ConfigDict(extra="forbid")
    fixture: Fixture


class Operation(BaseModel):
    operation_id: UUID
    kind: Literal["synthetic_checksum"]
    state: Literal["queued", "running", "succeeded", "failed"]
    created_at: datetime
    completed_at: datetime | None
    result: str | None
    failure: Literal["claims_exhausted"] | None


@router.post(
    "/test-operations",
    operation_id="admit_test_operation",
    openapi_extra=mutation(CSRF),
    responses={
        200: {"description": "Identical replay of the existing operation", "headers": headers()},
        202: {
            "description": "Committed operation and work item",
            "model": Operation,
            "headers": headers(),
        },
        **problems(409),
    },
)
def submit(
    data: Submission,
    request: Request,
    response: Response,
    owner: Trusted,
    key: Annotated[
        str,
        Header(
            alias="Idempotency-Key", min_length=1, max_length=128, pattern=r"^[A-Za-z0-9._~-]+$"
        ),
    ],
) -> Operation:
    """Queue a local checksum. Missing workspace or changed input returns 409.
    Full capacity or unavailable persistence returns 503. Replays return current status.
    """
    if len(request.headers.getlist("Idempotency-Key")) != 1:
        raise HTTPException(422)
    with database(request).transaction(owner.owner_id) as session:
        code, uid = admit(session, data.fixture, key)
        if code not in (200, 202):
            raise HTTPException(code)
        view = Operation.model_validate(status(session, owner.owner_id, uid))
    response.status_code = code
    return view


@router.get(
    "/operations/{id}",
    operation_id="get_operation",
    responses={200: {"headers": headers()}, **problems(404)},
)
def get_operation(id: UUID, request: Request, owner: Trusted) -> Operation:
    """Return the current owner's status with SHA-256 on success or a safe failure code."""
    with database(request).transaction(owner.owner_id) as session:
        row = status(session, owner.owner_id, id)
    if row is None:
        raise HTTPException(404)
    return Operation.model_validate(row)

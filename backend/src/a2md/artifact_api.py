"""Authorized immutable fixture reads. No filesystem paths in the API."""

import re
from datetime import datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel
from starlette.responses import StreamingResponse

from a2md.artifacts import lookup
from a2md.private_api import PREFIX, Trusted, database, headers, local_request, problems
from a2md.storage import UnsafeStorage, checked, root

router = APIRouter(
    prefix=PREFIX + "/artifacts",
    dependencies=[Depends(local_request)],
    responses=problems(401, 403, 404, 422, 500, 503),
)


class Metadata(BaseModel):
    artifact_id: UUID
    byte_size: int
    sha256: str
    media_type: str
    created_at: datetime
    state: Literal["available"]


def authorized(request, owner, artifact_id):
    row = lookup(database(request), owner.owner_id, artifact_id)
    if row is None:
        raise HTTPException(404)
    if row.state != "available":
        raise HTTPException(503)
    try:
        with root(request.app.state.settings) as directory:
            return row, checked(directory, row)
    except OSError, UnsafeStorage:
        raise HTTPException(503) from None


@router.get("/{id}", operation_id="get_artifact", responses={200: {"headers": headers()}})
def metadata(id: UUID, request: Request, owner: Trusted) -> Metadata:
    """Return verified metadata only for the authenticated owner's available artifact."""
    row, f = authorized(request, owner, id)
    f.close()
    return Metadata(
        artifact_id=row.id,
        byte_size=row.byte_size,
        sha256=row.sha256,
        media_type=row.media_type,
        created_at=row.created_at,
        state="available",
    )


def interval(values, size):
    """Ignore malformed or multiple ranges. Reject unsatisfiable single ranges."""
    if len(values) != 1:
        return None
    match = re.fullmatch(r"bytes=([0-9]*)-([0-9]*)", values[0].strip(), re.I)
    if not match or not any(match.groups()):
        return None
    left, right = match.groups()

    def number(value):
        # Saturate oversized numerals without parsing unbounded integers.
        digits = value.lstrip("0") or "0"
        return size + 1 if len(digits) > len(str(size)) else int(digits)

    start = number(left) if left else max(0, size - number(right))
    end = min(number(right), size - 1) if left and right else size - 1
    if start > end:
        raise HTTPException(416, headers={"Content-Range": f"bytes */{size}"})
    return start, end


class Binary(StreamingResponse):
    def __init__(self, file, start, count, **kwargs):
        self.file = file

        def chunks():
            remaining = count
            file.seek(start)
            while remaining:
                block = file.read(min(16384, remaining))
                if not block:
                    raise UnsafeStorage
                remaining -= len(block)
                yield block

        super().__init__(chunks(), **kwargs)

    async def __call__(self, scope, receive, send):
        try:
            await super().__call__(scope, receive, send)
        finally:
            self.file.close()


def fields(size):
    return {
        "Accept-Ranges": "bytes",
        "Content-Length": str(size),
        "Content-Disposition": 'attachment; filename="artifact.bin"',
        "X-Content-Type-Options": "nosniff",
    }


binary = {"application/octet-stream": {"schema": {"type": "string", "format": "binary"}}}
full = {"headers": headers(*fields(0))}
partial = {"headers": headers(*fields(0), "Content-Range"), "content": binary}
unsatisfied = problems(416)
unsatisfied[416]["headers"] = headers("Content-Range")


@router.get(
    "/{id}/content",
    operation_id="get_artifact_content",
    response_class=Response,
    responses={200: {**full, "content": binary}, 206: partial, **unsatisfied},
    openapi_extra={
        "parameters": [
            {
                "name": "Range",
                "in": "header",
                "required": False,
                "schema": {"type": "string"},
                "description": "One bytes=start-end, start- or -suffix range.",
            }
        ]
    },
)
def content(id: UUID, request: Request, owner: Trusted):
    """Download as an attachment. Malformed or multiple ranges yield full 200.
    Unsatisfiable single ranges return 416 with Content-Range after authorization.
    """
    row, f = authorized(request, owner, id)
    try:
        span = interval(request.headers.getlist("range"), row.byte_size)
        start, end = span or (0, row.byte_size - 1)
        count = end - start + 1
        info = fields(count)
        if span:
            info["Content-Range"] = f"bytes {start}-{end}/{row.byte_size}"
        return Binary(
            f,
            start,
            count,
            headers=info,
            status_code=206 if span else 200,
            media_type=row.media_type,
        )
    except BaseException:
        f.close()
        raise


@router.head(
    "/{id}/content",
    operation_id="head_artifact_content",
    response_class=Response,
    responses={
        200: full,
        **{
            code: {"description": spec["description"], "headers": spec["headers"]}
            for code, spec in problems(401, 403, 404, 422, 500, 503).items()
        },
    },
)
def head(id: UUID, request: Request, owner: Trusted):
    """Authorize and verify as for GET. Ignore Range and send full headers without bytes."""
    row, f = authorized(request, owner, id)
    f.close()
    return Response(headers=fields(row.byte_size), media_type=row.media_type)

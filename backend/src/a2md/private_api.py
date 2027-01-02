"""Development identity and the owner-scoped subset of API02."""

import hmac
import math
import time
from collections import deque
from http import HTTPStatus
from threading import Lock
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.security import APIKeyCookie
from pydantic import BaseModel, ConfigDict, SecretStr

from a2md.database import Database
from a2md.identity import InvalidCredential, LocalIdentity, Principal, csrf_proof
from a2md.problems import PROBLEM_JSON, REQUEST_ID, Problem
from a2md.workspaces import Workspaces

COOKIE = "a2md_session"
CSRF = "X-CSRF-Token"
PREFIX = "/api/v1"
cookie_auth = APIKeyCookie(name=COOKIE, scheme_name="Session", auto_error=False)


class LoginWindow:
    """A single bounded rolling window for this loopback application instance."""

    def __init__(self, limit):
        self.limit = limit
        self.lock = Lock()
        self.attempts = deque()

    def admit(self):
        with self.lock:
            now = time.monotonic()
            while self.attempts and self.attempts[0] <= now - 60:
                self.attempts.popleft()
            if len(self.attempts) >= self.limit:
                wait = math.ceil(self.attempts[0] + 60 - now)
                raise HTTPException(429, headers={"Retry-After": str(wait)})
            self.attempts.append(now)


def local_request(request: Request):
    cfg = request.app.state.settings
    host = f"{cfg.http_host}:{cfg.http_port}"
    scheme = request.scope["scheme"]
    if cfg.profile not in {"development", "test"} or scheme not in {"http", "https"}:
        raise HTTPException(403)
    if request.headers.getlist("host") != [host]:
        raise HTTPException(403)
    origins = request.headers.getlist("origin")
    if (request.method == "POST" or origins) and origins != [f"{scheme}://{host}"]:
        raise HTTPException(403)
    if request.query_params:
        raise HTTPException(422)


async def empty_body(request: Request):
    async for chunk in request.stream():
        if chunk:
            raise HTTPException(422)


def database(request: Request) -> Database:
    state = request.app.state
    with state.db_lock:
        if state.db is None:
            state.db = Database(state.settings)
    return state.db


def authenticated(
    request: Request, token: Annotated[str | None, Depends(cookie_auth)]
) -> Principal:
    if not token:
        raise InvalidCredential
    owner = LocalIdentity(database(request).identity).authenticate(token)
    if request.method == "POST":
        proofs = request.headers.getlist(CSRF)
        if len(proofs) != 1 or not hmac.compare_digest(
            proofs[0].encode(), csrf_proof(token).encode()
        ):
            raise HTTPException(403)
    return owner


Trusted = Annotated[Principal, Depends(authenticated)]


class Login(BaseModel):
    model_config = ConfigDict(extra="forbid")
    invitation_code: SecretStr


class IdentityView(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    owner_id: UUID
    display_name: str


class WorkspaceView(BaseModel):
    workspace_id: UUID
    owner_id: UUID


def headers(*names):
    return {name: {"schema": {"type": "string"}} for name in (REQUEST_ID, "Cache-Control", *names)}


def problems(*statuses):
    extra = {401: ("WWW-Authenticate",), 429: ("Retry-After",)}
    return {
        status: {
            "description": HTTPStatus(status).phrase,
            "headers": headers(*extra.get(status, ())),
            "content": {PROBLEM_JSON: {"schema": Problem.model_json_schema()}},
        }
        for status in statuses
    }


def mutation(*names):
    return {
        "parameters": [
            {
                "in": "header",
                "name": name,
                "required": True,
                "schema": {"type": "string"},
                "description": (
                    "Exact configured same-origin URL"
                    if name == "Origin"
                    else "Session-bound proof returned by login or GET /me"
                ),
            }
            for name in ("Origin", *names)
        ]
    }


router = APIRouter(
    prefix=PREFIX,
    dependencies=[Depends(local_request)],
    responses=problems(401, 403, 422, 500, 503),
)


@router.post(
    "/auth/invitation",
    operation_id="login_invitation",
    openapi_extra=mutation(),
    responses={200: {"headers": headers("Set-Cookie", CSRF)}, **problems(429)},
)
def login(data: Login, request: Request, response: Response) -> IdentityView:
    """Exchange an invitation for a fresh session and X-CSRF-Token.

    Replaces the presented session. The host-only HttpOnly cookie uses
    Path=/api/v1, SameSite=Strict and Secure except on local loopback HTTP.
    """
    state = request.app.state
    state.logins.admit()
    hours = state.settings.session_hours
    principal, token = LocalIdentity(database(request).identity).login(
        data.invitation_code.get_secret_value(), hours, request.cookies.get(COOKIE)
    )
    response.set_cookie(
        COOKIE,
        token,
        max_age=hours * 3600,
        path=PREFIX,
        secure=request.scope["scheme"] == "https",
        httponly=True,
        samesite="strict",
    )
    response.headers[CSRF] = csrf_proof(token)
    return IdentityView.model_validate(principal)


@router.post(
    "/auth/logout",
    operation_id="logout",
    status_code=204,
    openapi_extra=mutation(CSRF),
    dependencies=[Depends(empty_body)],
    responses={204: {"headers": headers("Set-Cookie")}},
)
def logout(request: Request, owner: Trusted) -> Response:
    """Revoke this session. Replays without a current session return 401."""
    LocalIdentity(database(request).identity).logout(request.cookies[COOKIE])
    response = Response(status_code=204)
    response.delete_cookie(
        COOKIE,
        path=PREFIX,
        secure=request.scope["scheme"] == "https",
        httponly=True,
        samesite="strict",
    )
    return response


@router.get("/me", operation_id="get_me", responses={200: {"headers": headers(CSRF)}})
def me(request: Request, response: Response, owner: Trusted) -> IdentityView:
    """Read the authenticated identity and refresh the browser's in-memory CSRF proof."""
    response.headers[CSRF] = csrf_proof(request.cookies[COOKIE])
    return IdentityView.model_validate(owner)


@router.post(
    "/workspace/initialize",
    operation_id="initialize_workspace",
    dependencies=[Depends(empty_body)],
    openapi_extra=mutation(CSRF),
    responses={200: {"headers": headers()}, 201: {"model": WorkspaceView, "headers": headers()}},
)
def initialize(request: Request, response: Response, owner: Trusted) -> WorkspaceView:
    """Empty body only. Create once (201) or return the same private workspace (200)."""
    workspace, new = Workspaces(database(request), owner.owner_id).initialize()
    response.status_code = 201 if new else 200
    return WorkspaceView(workspace_id=workspace.id, owner_id=owner.owner_id)


@router.get(
    "/workspace",
    operation_id="get_workspace",
    responses={200: {"headers": headers()}, **problems(404)},
)
def workspace(request: Request, owner: Trusted) -> WorkspaceView:
    """Read only the current owner's workspace. Return 404 before initialization."""
    current = Workspaces(database(request), owner.owner_id).current()
    if current is None:
        raise HTTPException(404)
    return WorkspaceView(workspace_id=current.id, owner_id=owner.owner_id)

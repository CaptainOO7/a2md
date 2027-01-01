"""Live test-profile identity checks. Secrets exist only in memory."""

import asyncio
from contextlib import asynccontextmanager
from datetime import timedelta
from uuid import uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select, text, update
from sqlalchemy.exc import ProgrammingError

from a2md.api import create_app
from a2md.config import Settings
from a2md.database import database_engine
from a2md.identity import AppSession, Invitation, fresh_token, selector
from a2md.invitations import provision
from a2md.private_api import COOKIE, CSRF
from a2md.workspaces import Owner, Workspace

pytestmark = pytest.mark.anyio
ORIGIN = "http://127.0.0.1:18081"
LOGIN = "/api/v1/auth/invitation"
LOGOUT = "/api/v1/auth/logout"
ME = "/api/v1/me"
SPACE = "/api/v1/workspace"
INIT = SPACE + "/initialize"


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
def cfg():
    settings = Settings(profile="test", session_hours=8, login_limit=20)
    assert settings.database == "a2md_test" and settings.postgres_port == 55432
    return settings


@pytest.fixture
def admin(cfg):
    engine = database_engine(cfg, "migration")
    try:
        with engine.connect() as c:
            assert c.exec_driver_sql("SELECT current_database(),current_user").one() == (
                "a2md_test",
                "a2md_test_migration",
            )
        yield engine
    finally:
        engine.dispose()


def issue(admin):
    label = uuid4().hex
    with admin.begin() as conn:
        return label, provision(conn, "issue", label)


@asynccontextmanager
async def browser(cfg, origin=ORIGIN):
    app = create_app(cfg)
    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url=origin) as http,
    ):
        yield http


async def login(http, code, origin=ORIGIN):
    return await http.post(LOGIN, json={"invitation_code": code}, headers={"Origin": origin})


def proof(response):
    return {"Origin": ORIGIN, CSRF: response.headers[CSRF]}


def denied(response, status=401):
    assert response.status_code == status
    assert response.headers["Cache-Control"] == "no-store"
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json()["request_id"] == response.headers["X-Request-ID"]
    if status == 401:
        assert response.json()["code"] == "unauthorized"


async def test_two_owners_and_switch(cfg, admin):
    first, a = issue(admin)
    _, b = issue(admin)
    async with browser(cfg) as left, browser(cfg) as right:
        denied(await left.get(ME, headers={"X-Owner-ID": str(uuid4())}))
        ra = await login(left, a)
        rb = await login(right, b)
        assert ra.status_code == rb.status_code == 200
        assert ra.json()["owner_id"] != rb.json()["owner_id"]
        assert set(ra.json()) == {"owner_id", "display_name"}
        assert ra.json()["display_name"] == first
        assert (await left.get(ME)).json() == ra.json()
        denied(await left.get(SPACE), 404)
        denied(await right.get(SPACE), 404)
        with admin.connect() as c:
            assert not c.scalar(
                select(Workspace.id).join(Owner).where(Owner.subject == "local:" + first)
            )
        created = await left.post(INIT, headers=proof(ra))
        other = await right.post(INIT, headers=proof(rb))
        assert created.status_code == other.status_code == 201
        assert set(created.json()) == {"workspace_id", "owner_id"}
        assert created.json()["owner_id"] == ra.json()["owner_id"]
        assert created.json()["workspace_id"] != other.json()["workspace_id"]
        again = await left.post(INIT, headers=proof(ra))
        assert again.status_code == 200 and again.json() == created.json()
        spoof = {"owner_id": rb.json()["owner_id"]}
        denied(await left.post(INIT, json=spoof, headers=proof(ra)), 422)
        denied(await left.post(INIT, json={}, headers=proof(ra)), 422)
        denied(await left.get(SPACE, params=spoof), 422)
        disguised = await left.get(
            SPACE, headers={"X-Owner-ID": spoof["owner_id"], "X-Employee-ID": spoof["owner_id"]}
        )
        assert disguised.json() == created.json()
        assert (await right.get(SPACE)).json() == other.json()
        with admin.begin() as c:
            provision(c, "disable", first)
        denied(await left.get(ME))
        denied(await login(left, a))
        assert (await right.get(SPACE)).json() == other.json()
        switched = await login(left, b)
        assert switched.json() == rb.json()
        assert (await left.get(SPACE)).json() == other.json()
        denied(await left.post(INIT, headers=proof(ra)), 403)
        assert (await left.post(LOGOUT, headers=proof(switched))).status_code == 204
        assert (await right.get(SPACE)).json() == other.json()


async def test_browser_protections(cfg, admin, caplog):
    _, code = issue(admin)
    async with browser(cfg) as http:
        denied(await http.post(LOGIN, json={"invitation_code": code}), 403)
        denied(await login(http, code, "https://example.invalid"), 403)
        denied(
            await http.post(
                LOGIN,
                json={"invitation_code": code, "employee_id": "fake"},
                headers={"Origin": ORIGIN},
            ),
            422,
        )
        response = await login(http, code)
        token = http.cookies[COOKIE]
        cookie = response.headers["set-cookie"].lower()
        assert all(
            x in cookie for x in ("httponly", "samesite=strict", "path=/api/v1", "max-age=28800")
        )
        assert "domain=" not in cookie and "secure" not in cookie
        assert "access-control-allow-origin" not in response.headers
        me = await http.get(ME)
        assert proof(me) == proof(response)
        for item in [me, response]:
            assert item.headers["Cache-Control"] == "no-store"
            for sensitive in (token, code):
                assert sensitive not in item.text
        for endpoint in (INIT, LOGOUT):
            for hdr in (
                {"Origin": ORIGIN},
                {CSRF: me.headers[CSRF]},
                {"Origin": ORIGIN, CSRF: "invalid"},
                {**proof(me), "Origin": "http://127.0.0.1:18080"},
            ):
                denied(await http.post(endpoint, headers=hdr), 403)
        assert (await http.post(INIT, headers=proof(me))).status_code == 201
        for value in (code, token, me.headers[CSRF]):
            assert value not in caplog.text
    secure = ORIGIN.replace("http:", "https:")
    async with browser(cfg, secure) as https:
        response = await login(https, code, secure)
        assert "Secure" in response.headers["set-cookie"]


async def test_sessions_and_logout(cfg, admin):
    _, code = issue(admin)
    async with browser(cfg) as http:
        old = fresh_token()[1]
        http.cookies.set(COOKIE, old, domain="127.0.0.1", path="/api/v1")
        denied(await http.get(ME))
        first = await login(http, code)
        assert http.cookies[COOKIE] != old
        token = http.cookies[COOKIE]
        initialized = await http.post(INIT, headers=proof(first))
        with admin.connect() as c:
            for name, secret in (("app_sessions", token), ("invitations", code)):
                row = c.execute(
                    text(f"SELECT row_to_json(t)::text FROM {name} t WHERE id=:id"),
                    {"id": selector(secret)},
                ).scalar_one()
                assert secret not in row and secret.split(".")[1] not in row
            assert c.scalar(
                select(AppSession.expires_at - AppSession.issued_at).where(
                    AppSession.id == selector(token)
                )
            ) == timedelta(hours=8)
    async with browser(cfg) as http:
        http.cookies.set(COOKIE, token, domain="127.0.0.1", path="/api/v1")
        assert (await http.get(ME)).json() == first.json()
        logged_out = await http.post(LOGOUT, headers=proof(first))
        assert logged_out.status_code == 204 and COOKIE not in http.cookies
        denied(await http.post(LOGOUT, headers=proof(first)))
        denied(await http.get(ME, headers={"Cookie": f"{COOKIE}={token}"}))
        again = await login(http, code)
        assert again.json() == first.json() and http.cookies[COOKIE] != token
        assert (await http.get(SPACE)).json() == initialized.json()


@pytest.mark.parametrize(
    "action", ["rotate", "revoke", "disable", "owner_only", "expired_invite", "expired_session"]
)
async def test_lifecycle(action, cfg, admin):
    label, code = issue(admin)
    async with browser(cfg) as http:
        first = await login(http, code)
        token = http.cookies[COOKIE]
        with admin.begin() as c:
            if action == "owner_only":
                c.execute(
                    update(Owner).where(Owner.subject == "local:" + label).values(enabled=False)
                )
            elif action.startswith("expired"):
                model, key = (
                    (Invitation, code) if action == "expired_invite" else (AppSession, token)
                )
                c.execute(
                    update(model)
                    .where(model.id == selector(key))
                    .values(
                        issued_at=func.now() - timedelta(days=2),
                        expires_at=func.now() - timedelta(days=1),
                    )
                )
            else:
                replacement = provision(c, action, label)
        denied(await http.get(ME))
        denied(await http.post(INIT, headers=proof(first)))
        if action != "expired_session":
            denied(await login(http, code))
        if action == "rotate":
            assert (await login(http, replacement)).json() == first.json()
    async with browser(cfg) as restarted:
        denied(await restarted.get(ME, headers={"Cookie": f"{COOKIE}={token}"}))


async def test_rejection_and_throttle(cfg, admin):
    _, valid = issue(admin)
    bad = valid[:33] + fresh_token()[1][33:]
    async with browser(cfg.model_copy(update={"login_limit": 3})) as http:
        failures = []
        for value in ("broken", fresh_token()[1], bad):
            result = await login(http, value)
            denied(result)
            assert value not in result.text
            failures.append(result.json()["detail"])
        assert len(set(failures)) == 1
        result = await login(http, valid)
        denied(result, 429)
        assert 1 <= int(result.headers["Retry-After"]) <= 60


async def test_concurrent_init(cfg, admin):
    _, code = issue(admin)
    async with browser(cfg) as http:
        auth = await login(http, code)
        responses = await asyncio.gather(*(http.post(INIT, headers=proof(auth)) for _ in range(6)))
        assert sorted(r.status_code for r in responses) == [200] * 5 + [201]
        assert len({r.json()["workspace_id"] for r in responses}) == 1


@pytest.mark.parametrize(
    ("role", "target"),
    [
        ("runtime", "invitations"),
        ("runtime", "app_sessions"),
        ("identity", "workspaces"),
        ("identity", "owners"),
    ],
)
async def test_table_isolation(cfg, role, target):
    engine = database_engine(cfg, role)
    try:
        with pytest.raises(ProgrammingError) as error, engine.connect() as c:
            c.exec_driver_sql(f"SELECT * FROM {target} LIMIT 0")
        assert error.value.orig.sqlstate == "42501"
    finally:
        engine.dispose()


async def test_switch_active_principal(cfg, admin):
    _, a = issue(admin)
    _, b = issue(admin)
    async with browser(cfg) as http:
        first = await login(http, a)
        previous = http.cookies[COOKIE]
        denied(await login(http, "malformed"))
        assert (await http.get(ME)).json() == first.json()
        second = await login(http, b)
        assert second.json() != first.json()
        assert (await http.get(ME)).json() == second.json()
        denied(await http.get(ME, headers={"Cookie": f"{COOKIE}={previous}"}))
        denied(await http.post(INIT, headers=proof(first)), 403)


async def test_restricted_identity_grants(cfg):
    engine = database_engine(cfg, "identity")
    try:
        with engine.connect() as c:
            assert not any(
                c.exec_driver_sql("""
                SELECT has_table_privilege('invitations','INSERT,DELETE,UPDATE'),
                       has_any_column_privilege('owners','UPDATE'),
                       has_column_privilege('app_sessions','owner_id','UPDATE'),
                       has_column_privilege('app_sessions','expires_at','UPDATE'),
                       has_table_privilege('app_sessions','DELETE'),
                       has_schema_privilege('public','CREATE')
            """).one()
            )
    finally:
        engine.dispose()


async def test_profile_guard(cfg):
    async with browser(cfg.model_copy(update={"profile": "unsupported"})) as http:
        denied(await login(http, fresh_token()[1]), 403)
        denied(await http.get(ME), 403)

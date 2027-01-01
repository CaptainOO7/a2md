"""Real dedicated PostgreSQL. Run serially with no independent test worker."""

import asyncio
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from dataclasses import replace
from hashlib import sha256
from uuid import uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, text
from sqlalchemy.exc import ProgrammingError

from a2md.api import create_app
from a2md.config import Settings
from a2md.database import Database, database_engine
from a2md.invitations import provision
from a2md.operations import admit, status
from a2md.worker import Queue, checksum
from a2md.workspaces import Owner, Workspaces

POST = "/api/v1/test-operations"
GET = "/api/v1/operations/"
ORIGIN = "http://127.0.0.1:18081"
BODY = {"fixture": "alpha"}


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
def lane():
    cfg = Settings(profile="test", pool_size=2)
    assert cfg.database == "a2md_test" and cfg.postgres_port == 55432
    engine = database_engine(cfg, "migration")
    db = Database(cfg)
    queue = Queue(cfg)
    try:
        with engine.connect() as c:
            assert c.exec_driver_sql("SELECT current_database(),current_user").one() == (
                "a2md_test",
                "a2md_test_migration",
            )
            assert not c.scalar(text("SELECT count(*) FROM work_items WHERE NOT done"))
        yield db, engine, queue
    finally:
        queue.engine.dispose()
        db.close()
        engine.dispose()


def owner(lane, initialize=True):
    db, engine, _ = lane
    label = uuid4().hex
    with engine.begin() as c:
        code = provision(c, "issue", label)
        uid = c.scalar(select(Owner.id).where(Owner.subject == "local:" + label))
    if initialize:
        Workspaces(db, uid).initialize()
    return uid, label, code


def enqueue(db, uid):
    with db.transaction(uid) as s:
        return admit(s, "alpha", uuid4().hex)


def finish(queue, claim):
    name = queue.advance(claim, "input")
    assert queue.advance(claim, "success", checksum(name)) == "accepted"


@asynccontextmanager
async def client(cfg, code):
    app = create_app(cfg)
    async with (
        app.router.lifespan_context(app),
        AsyncClient(
            base_url=ORIGIN, transport=ASGITransport(app=app), headers={"Origin": ORIGIN}
        ) as c,
    ):
        r = await c.post("/api/v1/auth/invitation", json={"invitation_code": code})
        assert r.status_code == 200
        c.headers["X-CSRF-Token"] = r.headers["X-CSRF-Token"]
        yield c


@pytest.mark.anyio
async def test_admission(lane, caplog):
    db, engine, q = lane
    a, label, first = owner(lane, False)
    b, _, second = owner(lane)
    key = uuid4().hex
    hdr = {"Idempotency-Key": key}
    async with client(q.settings, first) as x, client(q.settings, second) as y:
        assert (await x.post(POST, json=BODY, headers=hdr)).status_code == 409
        Workspaces(db, a).initialize()
        assert (await x.post(POST, json=BODY)).status_code == 422
        for invalid in ["a" * 129, "unsafe key", ""]:
            assert (
                await x.post(POST, json=BODY, headers={"Idempotency-Key": invalid})
            ).status_code == 422
        for field in ("owner_id", "path", "handler", "command", "url", "crash"):
            assert (await x.post(POST, json={**BODY, field: "bad"}, headers=hdr)).status_code == 422
        assert (await x.post(POST, json={"fixture": "unknown"}, headers=hdr)).status_code == 422
        for bad in [{"Origin": "https://example.invalid"}, {"X-CSRF-Token": "wrong"}]:
            assert (await x.post(POST, json=BODY, headers=hdr | bad)).status_code == 403
        results = await asyncio.gather(*(x.post(POST, json=BODY, headers=hdr) for _ in range(6)))
        assert sorted(r.status_code for r in results) == [200] * 5 + [202]
        assert len({r.json()["operation_id"] for r in results}) == 1
        initial = results[0].json()
        assert initial["state"] == "queued" and initial["created_at"].endswith("Z")
        assert set(initial) == {
            "operation_id",
            "kind",
            "state",
            "result",
            "failure",
            "created_at",
            "completed_at",
        }
        path = GET + initial["operation_id"]
        assert (await x.post(POST, json={"fixture": "beta"}, headers=hdr)).status_code == 409
        other = await y.post(POST, json=BODY, headers=hdr | {"X-Owner-ID": str(a)})
        assert other.status_code == 202 and other.json()["operation_id"] != initial["operation_id"]
        assert (await x.get(GET + other.json()["operation_id"])).status_code == 404
        for url in [path, GET + str(uuid4())]:
            r = await y.get(url, headers={"X-Owner-ID": str(a)})
            assert r.status_code == 404 and r.json()["code"] == "not_found"
            assert r.json()["request_id"] == r.headers["x-request-id"]
        with engine.connect() as c:
            assert c.scalar(text("SELECT count(*) FROM work_items WHERE NOT done")) == 2
        assert (await x.post("/api/v1/auth/logout")).status_code == 204
        assert (await x.get(path)).status_code == 401
        assert (await x.post(POST, json=BODY, headers=hdr)).status_code == 401
        with engine.begin() as c:
            replacement = provision(c, "rotate", label)
        finish(q, q.claim())
        finish(q, q.claim())
        async with client(q.settings, replacement) as z:
            replay = await z.post(POST, json=BODY, headers=hdr)
            assert replay.status_code == 200 and replay.json() == (await z.get(path)).json()
            assert replay.json()["result"] == sha256(b"a2md:alpha").hexdigest()
            assert replay.json()["completed_at"].endswith("Z")
        assert key not in caplog.text
        with db.transaction(b) as s:
            assert (
                s.scalar(text("SELECT count(*) FROM operations WHERE owner_id=:a"), {"a": a}) == 0
            )


def test_claims(lane):
    db, engine, q = lane
    a, b, c = [owner(lane)[0] for _ in range(3)]
    ids = [enqueue(db, o).op_id for o in [a, a, b, c]]
    with ThreadPoolExecutor(4) as pool:
        claims = [r for r in pool.map(lambda _: q.claim(), range(4)) if r]
    assert len(claims) == 2 and {r.principal for r in claims} == {a, b}
    first = next(r for r in claims if r.principal == a)
    with db.transaction(a) as s:
        assert status(s, a, ids[0]).state == "running"
        assert status(s, a, ids[1]).state == "queued"
    finish(q, first)
    third = q.claim()
    assert third.principal == c
    finish(q, third)
    finish(q, next(r for r in claims if r.principal == b))
    finish(q, q.claim())
    assert q.claim() is None


def test_bounds(lane):
    db, _, q = lane
    a, b, c = [owner(lane)[0] for _ in range(3)]
    with ThreadPoolExecutor(4) as pool:
        for uid in [a, b]:
            codes = list(pool.map(lambda _, uid=uid: enqueue(db, uid).outcome, range(18)))
            assert sorted(codes) == [202] * 16 + [503] * 2
    assert enqueue(db, c).outcome == 503
    for i in range(32):
        claim = q.claim()
        assert claim.principal == (a if i % 2 == 0 else b)
        finish(q, claim)
    assert q.claim() is None


def test_expiry(lane):
    db, engine, q = lane
    uid = owner(lane)[0]
    op = enqueue(db, uid).op_id
    for gen in range(1, 4):
        claim = q.claim()
        assert claim.generation == gen
        assert q.advance(claim, "renew") == "renewed"
        assert q.advance(replace(claim, ticket=uuid4()), "input") is None
        with engine.begin() as c:
            c.execute(
                text("UPDATE work_items SET lease_until=clock_timestamp() WHERE id=:id"),
                {"id": claim.item},
            )
        for action in ["renew", "failure", "success"]:
            assert q.advance(claim, action, checksum("alpha")) is None
    assert q.claim() is None
    with db.transaction(uid) as s:
        row = status(s, uid, op)
        assert row.state == "failed" and row.failure == "claims_exhausted" and row.result is None


def test_delay(lane):
    db, engine, q = lane
    uid = owner(lane)[0]
    op = enqueue(db, uid).op_id
    enqueue(db, uid)
    first = q.claim()
    assert q.advance(first, "failure") == "accepted"
    later = q.claim()
    assert later.item != first.item
    finish(q, later)
    for gen in (2, 3):
        with engine.begin() as c:
            c.execute(
                text("UPDATE work_items SET available_at=clock_timestamp() WHERE id=:id"),
                {"id": first.item},
            )
        current = q.claim()
        assert current.generation == gen
        assert q.advance(current, "failure") == "accepted"
    with db.transaction(uid) as s:
        assert status(s, uid, op).failure == "claims_exhausted"


def test_privileges_and_pool(lane):
    db, _, q = lane
    a, b = [owner(lane)[0] for _ in range(2)]
    op = enqueue(db, a).op_id
    for who in (a, b, a):
        with db.transaction(who) as s:
            assert s.scalar(
                text("SELECT count(*) FROM operations WHERE id=:id"), {"id": op}
            ) == int(who == a)
        with db.engine.connect() as c:
            assert c.scalar(text("SELECT count(*) FROM operations")) == 0
    for engine, tables in [
        (
            q.engine,
            ["operations", "work_items", "artifacts", "app_sessions", "invitations", "owners"],
        ),
        (db.engine, ["work_items"]),
        (db.identity, ["operations", "work_items"]),
    ]:
        for table in tables:
            with pytest.raises(ProgrammingError), engine.connect() as c:
                c.exec_driver_sql(f"SELECT * FROM {table} LIMIT 0")
    with pytest.raises(ProgrammingError), db.engine.connect() as c:
        c.exec_driver_sql("SELECT * FROM claim_checksum(15)")
    finish(q, q.claim())


@pytest.mark.anyio
async def test_commit_failure_and_disablement(lane):
    from sqlalchemy import event

    db, engine, q = lane
    uid, label, code = owner(lane)
    app = create_app(q.settings)
    headers = {"Idempotency-Key": uuid4().hex}

    def abort(c):
        c.exec_driver_sql("SELECT 1/0")

    async with (
        app.router.lifespan_context(app),
        AsyncClient(
            base_url=ORIGIN, transport=ASGITransport(app=app), headers={"Origin": ORIGIN}
        ) as client,
    ):
        auth = await client.post("/api/v1/auth/invitation", json={"invitation_code": code})
        headers["X-CSRF-Token"] = auth.headers["X-CSRF-Token"]
        event.listen(app.state.db.engine, "commit", abort, once=True)
        r = await client.post(POST, json=BODY, headers=headers)
        assert r.status_code == 503 and r.json()["code"] == "service_unavailable"
        with engine.connect() as c:
            for table in ("operations", "work_items"):
                assert not c.scalar(
                    text(f"SELECT count(*) FROM {table} WHERE owner_id=:id"), {"id": uid}
                )
        response = await client.post(POST, json=BODY, headers=headers)
        assert response.status_code == 202
        with engine.begin() as c:
            provision(c, "disable", label)
        assert (await client.post(POST, json=BODY, headers=headers)).status_code == 401
        assert enqueue(db, uid).outcome == 401
        finish(q, q.claim())
        with db.transaction(uid) as s:
            assert status(s, uid, response.json()["operation_id"]).state == "succeeded"

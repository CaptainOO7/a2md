"""Dedicated test database and actual macOS filesystem, including crash recovery."""

import hashlib
import os
import signal
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from pathlib import Path
from uuid import uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select, text
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from a2md import fixtures as fx
from a2md import storage
from a2md.api import create_app
from a2md.artifacts import Artifact, lookup
from a2md.config import Settings
from a2md.database import Database, database_engine
from a2md.invitations import provision
from a2md.workspaces import Owner, Workspaces

ORIGIN = "http://127.0.0.1:18081"
DIGEST = "7daca2095d0438260fa849183dfc67faa459fdf4936e1bc91eec6b281b27e4c2"
BASE = "/api/v1/artifacts/"


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture(scope="module")
def env():
    cfg = Settings(profile="test", pool_size=1)
    assert cfg.database == "a2md_test" and cfg.postgres_port == 55432
    assert cfg.credential_dir.resolve() == Path(".local").resolve()
    db = Database(cfg)
    engine = database_engine(cfg, "migration")
    try:
        with engine.connect() as c:
            assert c.exec_driver_sql("select current_database(),current_user").one() == (
                "a2md_test",
                "a2md_test_migration",
            )
        assert db.ready()
        yield cfg, engine, db
    finally:
        db.close()
        engine.dispose()


def identity(env):
    _, engine, db = env
    label = uuid4().hex
    with engine.begin() as c:
        code = provision(c, "issue", label)
        owner = c.scalar(select(Owner.id).where(Owner.subject == "local:" + label))
    Workspaces(db, owner).initialize()
    return label, owner, code


def row_for(engine, owner):
    with Session(engine) as session:
        return session.scalars(select(Artifact).where(Artifact.owner_id == owner)).one()


@asynccontextmanager
async def browser(cfg, code=None):
    app = create_app(cfg)
    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url=ORIGIN) as client,
    ):
        if code:
            r = await client.post(
                "/api/v1/auth/invitation",
                headers={"Origin": ORIGIN},
                json={"invitation_code": code},
            )
            assert r.status_code == 200
        yield client


def error(r, status):
    assert r.status_code == status
    assert r.headers["content-type"] == "application/problem+json"
    assert r.headers["cache-control"] == "no-store"
    if r.request.method == "HEAD":
        assert not r.content
    else:
        assert r.headers["x-request-id"] == r.json()["request_id"]
        assert r.json()["status"] == status


@pytest.mark.anyio
async def test_two_owners(env):
    cfg, engine, db = env
    a, b = identity(env), identity(env)
    rows = []
    for label, owner, code in [a, b]:
        uid = fx.register(cfg, engine, label)
        row = lookup(db, owner, uid)
        rows.append(row)
        assert row.owner_id == owner and row.byte_size == fx.SIZE and row.sha256 == DIGEST
        assert row.state == "available" and row.published_at is not None
        with storage.root(cfg) as d, storage.checked(d, row) as f:
            assert hashlib.file_digest(f, "sha256").hexdigest() == DIGEST
        async with browser(cfg, code) as http:
            path = BASE + str(uid)
            meta = await http.get(path)
            assert meta.status_code == 200 and meta.json()["created_at"].endswith("Z")
            assert meta.json() == dict(
                artifact_id=str(uid),
                byte_size=fx.SIZE,
                sha256=DIGEST,
                media_type="application/octet-stream",
                state="available",
                created_at=meta.json()["created_at"],
            )
            full = await http.get(path + "/content")
            assert full.status_code == 200 and full.content == fx.fixture()
            assert full.headers["x-content-type-options"] == "nosniff"
            assert full.headers["content-disposition"].startswith("attachment")
            assert full.headers["cache-control"] == "no-store"
            assert full.headers["content-type"] == "application/octet-stream"
            assert full.headers["content-length"] == str(fx.SIZE)
            part = await http.get(path + "/content", headers={"Range": "bytes=5-9"})
            assert part.status_code == 206 and part.content == full.content[5:10]
    x, y = rows
    assert x.id != y.id and x.inode != y.inode and x.storage_key != y.storage_key
    for mine, other, code in [(x, y, a[2]), (y, x, b[2])]:
        async with browser(cfg, code) as http:
            for method, suffix in [("GET", ""), ("GET", "/content"), ("HEAD", "/content")]:
                results = []
                for uid in [other.id, uuid4()]:
                    r = await http.request(
                        method,
                        BASE + str(uid) + suffix,
                        headers={"Range": "bytes=999999-", "X-Owner-ID": str(other.owner_id)},
                    )
                    error(r, 404)
                    assert "content-range" not in r.headers and "accept-ranges" not in r.headers
                    assert "content-disposition" not in r.headers and DIGEST not in r.text
                    results.append(
                        (r.headers["content-length"], r.json()["detail"] if r.content else "")
                    )
                assert results[0] == results[1]
            error(
                await http.get(BASE + str(mine.id), params={"owner_id": str(other.owner_id)}), 422
            )
    async with browser(cfg) as http:
        for method, suffix in [("GET", ""), ("GET", "/content"), ("HEAD", "/content")]:
            r = await http.request(
                method, BASE + str(x.id) + suffix, headers={"Range": "bytes=999999-"}
            )
            error(r, 401)
            assert "content-range" not in r.headers


@pytest.mark.anyio
async def test_ranges(env):
    cfg, engine, _ = env
    label, _, code = identity(env)
    path = BASE + str(fx.register(cfg, engine, label)) + "/content"
    async with browser(cfg, code) as http:
        for value, start, end in [
            ("1-8", 1, 8),
            ("65530-", 65530, 65535),
            ("-3", 65533, 65535),
            ("0-999999", 0, 65535),
            ("0-0", 0, 0),
        ]:
            r = await http.get(path, headers={"Range": "bytes=" + value})
            assert r.status_code == 206 and r.content == fx.fixture()[start : end + 1]
            assert r.headers["content-range"] == f"bytes {start}-{end}/65536"
            assert int(r.headers["content-length"]) == end - start + 1
        for value in ("65536-", "-0", "9-5", "9" * 5000 + "-"):
            r = await http.get(path, headers={"Range": "bytes=" + value})
            error(r, 416)
            assert r.headers["content-range"] == "bytes */65536"
            assert r.json()["code"] == "range_not_satisfiable"
        for value in ("bytes=abc", "bytes=1-2,4-5", "units=0-1", "bytes=-"):
            r = await http.get(path, headers={"Range": value})
            assert r.status_code == 200 and r.content == fx.fixture()
        r = await http.head(path, headers={"Range": "bytes=1-2"})
        assert r.status_code == 200 and r.content == b"" and "content-range" not in r.headers
        assert r.headers["content-length"] == "65536" and r.headers["accept-ranges"] == "bytes"


def test_rls(env):
    cfg, engine, db = env
    label, owner, _ = identity(env)
    other = identity(env)[1]
    uid = fx.register(cfg, engine, label)
    query = text("select id from artifacts where id=:id")
    for who, expected in [(owner, uid), (other, None), (owner, uid)]:
        with db.transaction(who) as s:
            assert s.scalar(query, {"id": uid}) == expected
        with db.engine.connect() as c:
            assert c.scalar(query, {"id": uid}) is None
    with pytest.raises(ProgrammingError), db.transaction(owner) as s:
        s.execute(text("update artifacts set state='released' where id=:id"), {"id": uid})
    with pytest.raises(ProgrammingError), db.identity.connect() as c:
        c.execute(query, {"id": uid})


def test_limits(env):
    cfg, engine, _ = env
    label = identity(env)[0]
    with pytest.raises(fx.AdmissionError, match="fixture_size"):
        fx.register(cfg, engine, label, storage.MIB + 1)
    with pytest.raises(fx.AdmissionError, match="physical_reserve"):
        fx.register(cfg, engine, label, floor=1 << 60)
    with pytest.raises(fx.AdmissionError, match="managed_capacity"):
        fx.register(cfg, engine, label, profile_limit=fx.SIZE - 1)

    def attempt(_):
        try:
            fx.register(cfg, engine, label, owner_limit=fx.SIZE)
            return "accepted"
        except fx.AdmissionError as exc:
            return str(exc)

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(attempt, range(2))) == ["accepted", "owner_capacity"]


@pytest.mark.parametrize(
    ("point", "expected"),
    [
        ("intent", "released"),
        ("partial", "released"),
        ("staged", "available"),
        ("published", "available"),
        ("accepted", "available"),
    ],
)
def test_kill(env, point, expected):
    cfg, engine, db = env
    label, owner, _ = identity(env)
    script = """
import os,signal,sys
from a2md.config import Settings
from a2md.database import database_engine
from a2md.fixtures import register
def crash(step):
    if step==sys.argv[2]:
        os.kill(os.getpid(),signal.SIGKILL)
cfg=Settings(profile="test")
register(cfg,database_engine(cfg,"migration"),sys.argv[1],checkpoint=crash)
"""
    result = subprocess.run([sys.executable, "-I", "-c", script, label, point], timeout=15)
    assert result.returncode == -signal.SIGKILL
    before = row_for(engine, owner)
    assert before.state == ("available" if point == "accepted" else "reserved")
    assert (lookup(db, owner, before.id) is None) == (point != "accepted")
    if point != "accepted":
        with pytest.raises(fx.AdmissionError, match="owner_capacity"):
            fx.register(cfg, engine, label, owner_limit=fx.SIZE)
    for _ in range(2):
        fx.recover(cfg, engine)
        after = row_for(engine, owner)
        assert after.state == expected and after.id == before.id and after.inode == before.inode
        with storage.root(cfg) as directory:
            assert fx.present(directory, storage.key(after, True)) is None
            if expected == "available":
                with storage.checked(directory, after) as f:
                    assert f.read() == fx.fixture()
    if expected == "released":
        fx.register(cfg, engine, label, owner_limit=fx.SIZE)


@pytest.mark.anyio
@pytest.mark.parametrize("damage", ["missing", "corrupt", "symlink", "fifo"])
async def test_unavailable(env, damage, tmp_path):
    cfg, engine, _ = env
    label, owner, code = identity(env)
    uid = fx.register(cfg, engine, label)
    row = row_for(engine, owner)
    outside = tmp_path / "outside"
    outside.write_bytes(fx.fixture())
    with storage.root(cfg, exclusive=True) as d:
        name = storage.key(row)
        with storage.checked(d, row):
            pass
        if damage == "corrupt":
            os.chmod(name, 0o600, dir_fd=d)
            with os.fdopen(os.open(name, os.O_WRONLY | os.O_NOFOLLOW, dir_fd=d), "wb") as f:
                f.write(b"X")
                os.fchmod(f.fileno(), 0o400)
        else:
            os.unlink(name, dir_fd=d)
            if damage == "symlink":
                os.symlink(outside, name, dir_fd=d)
            if damage == "fifo":
                os.mkfifo(name, 0o600, dir_fd=d)
    async with browser(cfg, code) as http:
        for method, suffix in [("GET", ""), ("GET", "/content"), ("HEAD", "/content")]:
            r = await http.request(method, BASE + str(uid) + suffix, headers={"Range": "bytes=0-2"})
            error(r, 503)
            assert "content-range" not in r.headers
        fx.recover(cfg, engine)
        assert row_for(engine, owner).state == "invalid"
        error(await http.get(BASE + str(uid)), 503)
    assert outside.read_bytes() == fx.fixture()
    if damage in ("symlink", "fifo"):
        with storage.root(cfg, exclusive=True) as d:
            os.unlink(name, dir_fd=d)


def test_no_clobber(env):
    cfg, engine, _ = env
    label, owner, _ = identity(env)

    def collide(step):
        if step == "staged":
            row = row_for(engine, owner)
            with storage.root(cfg) as d:
                with os.fdopen(
                    os.open(storage.key(row), storage.CREATE, 0o600, dir_fd=d), "wb"
                ) as f:
                    f.write(b"occupied")

    with pytest.raises(FileExistsError):
        fx.register(cfg, engine, label, checkpoint=collide)
    fx.recover(cfg, engine)
    row = row_for(engine, owner)
    assert row.state == "blocked"
    with storage.root(cfg) as d:
        with os.fdopen(os.open(storage.key(row), storage.READ, dir_fd=d), "rb") as f:
            assert f.read() == b"occupied"


def test_competing_publications(env):
    cfg, engine, _ = env
    label, owner, _ = identity(env)

    class Interrupted(Exception):
        pass

    def interrupt(step):
        if step == "staged":
            raise Interrupted

    with pytest.raises(Interrupted):
        fx.register(cfg, engine, label, checkpoint=interrupt)
    row = row_for(engine, owner)
    with storage.root(cfg, exclusive=True) as d:

        def publish(_):
            try:
                storage.publish(d, row)
                return 1
            except FileExistsError, FileNotFoundError:
                return 0

        with ThreadPoolExecutor(2) as pool:
            assert sum(pool.map(publish, range(2))) == 1
    fx.recover(cfg, engine)
    assert row_for(engine, owner).state == "available"


def test_roots(env):
    cfg, _, _ = env
    with storage.root(cfg) as d, storage.root(Settings(profile="development")) as other:
        assert not os.path.sameopenfile(d, other)
        assert os.fstat(d).st_mode & 0o777 == 0o700


@pytest.mark.parametrize("failure", ["flush", "acceptance", "wrong_digest"])
def test_registration_failure(env, monkeypatch, failure):
    from sqlalchemy import event
    from sqlalchemy.exc import DBAPIError

    cfg, engine, db = env
    label, owner, _ = identity(env)

    def fail_flush(fd):
        raise OSError("injected sync failure")

    def abort_commit(connection):
        # Make the real PostgreSQL transaction fail after UPDATE and before COMMIT.
        connection.exec_driver_sql("SELECT 1/0")

    def inject(point):
        if point == "published" and failure == "acceptance":
            event.listen(engine, "commit", abort_commit, once=True)
        if point == "staged" and failure == "wrong_digest":
            row = row_for(engine, owner)
            with storage.root(cfg) as d:
                name = storage.key(row, True)
                os.chmod(name, 0o600, dir_fd=d)
                with os.fdopen(os.open(name, os.O_WRONLY | os.O_NOFOLLOW, dir_fd=d), "wb") as f:
                    f.write(b"X")
                    os.fchmod(f.fileno(), 0o400)

    with monkeypatch.context() as patch:
        if failure == "flush":
            patch.setattr(storage, "flush", fail_flush)
        expected = {
            "flush": OSError,
            "acceptance": DBAPIError,
            "wrong_digest": storage.UnsafeStorage,
        }
        with pytest.raises(expected[failure]):
            fx.register(cfg, engine, label, checkpoint=inject)
    row = row_for(engine, owner)
    assert row.state == "reserved" and lookup(db, owner, row.id) is None
    fx.recover(cfg, engine)
    assert row_for(engine, owner).state == (
        "released" if failure == "wrong_digest" else "available"
    )


def test_concurrent_profile_limit(env):
    cfg, engine, _ = env
    labels = [identity(env)[0] for _ in range(2)]
    with engine.connect() as c:
        occupied = c.scalar(
            select(func.sum(Artifact.byte_size)).where(Artifact.state != "released")
        )

    def attempt(label):
        try:
            fx.register(cfg, engine, label, size=fx.SIZE, profile_limit=(occupied or 0) + fx.SIZE)
            return "accepted"
        except fx.AdmissionError as exc:
            return str(exc)

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(attempt, labels)) == ["accepted", "managed_capacity"]


def test_mismatched_database(env):
    _, engine, _ = env
    with pytest.raises(storage.UnsafeStorage):
        fx.recover(Settings(profile="development"), engine)

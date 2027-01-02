"""Explicit opt-in tests against the private, migrated test cluster."""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier
from uuid import uuid4

import psycopg
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import inspect, select, text
from sqlalchemy.exc import IntegrityError, ProgrammingError, TimeoutError
from sqlalchemy.orm import Session

from a2md.api import create_app
from a2md.config import Settings
from a2md.database import Database, database_engine
from a2md.workspaces import Owner, Workspace, Workspaces


@pytest.fixture(scope="module")
def settings():
    cfg = Settings(profile="test", pool_size=1, timeout_seconds=2)
    assert cfg.database == "a2md_test" and cfg.postgres_port == 55432
    assert cfg.credential_dir.resolve() == Path(".local").resolve()
    return cfg


@pytest.fixture(scope="module")
def db(settings):
    database = Database(settings)
    try:
        assert database.ready()
        yield database
    finally:
        database.close()


@pytest.fixture(scope="module")
def migration(settings):
    engine = database_engine(settings, "migration")
    try:
        with engine.connect() as conn:
            assert conn.exec_driver_sql("SELECT current_database(),current_user").one() == (
                "a2md_test",
                "a2md_test_migration",
            )
        yield engine
    finally:
        engine.dispose()


def synthetic(migration):
    with Session(migration, expire_on_commit=False) as session, session.begin():
        owner = Owner(subject=f"fixture-{uuid4()}", display_name="Synthetic owner")
        session.add(owner)
        session.flush()
        return owner.id


@pytest.fixture(scope="module")
def owners(migration):
    return synthetic(migration), synthetic(migration)


def test_installed_schema(migration):
    schema = inspect(migration)
    assert set(schema.get_table_names()) == {
        "owners",
        "workspaces",
        "alembic_version",
        "invitations",
        "app_sessions",
        "artifacts",
        "operations",
        "work_items",
    }
    for name, field in [("owners", "subject"), ("workspaces", "owner_id")]:
        assert schema.get_pk_constraint(name)["constrained_columns"] == ["id"]
        assert [field] in [u["column_names"] for u in schema.get_unique_constraints(name)]
        assert all(not c["nullable"] for c in schema.get_columns(name))
    (fk,) = schema.get_foreign_keys("workspaces")
    assert (fk["constrained_columns"], fk["referred_table"], fk["referred_columns"]) == (
        ["owner_id"],
        "owners",
        ["id"],
    )
    with migration.connect() as conn:
        assert (
            conn.exec_driver_sql("SELECT version_num FROM alembic_version").scalar_one() == "0004"
        )
        assert set(
            conn.exec_driver_sql(
                "SELECT cmd FROM pg_policies WHERE schemaname='public' AND tablename='workspaces'"
            ).scalars()
        ) == {"SELECT", "INSERT", "UPDATE", "DELETE"}


@pytest.mark.parametrize("profile", ["development", "test"])
@pytest.mark.parametrize("purpose", ["runtime", "migration", "identity", "worker"])
def test_login_boundaries(settings, profile, purpose):
    cfg = settings.model_copy(update={"profile": profile})
    engine = database_engine(cfg, purpose)
    try:
        with engine.connect() as conn:
            row = conn.exec_driver_sql("""
                SELECT current_database(),current_user,current_setting('server_version'),
                rolsuper,rolbypassrls,rolcreatedb,rolcreaterole,
                has_schema_privilege('public','CREATE'),
                has_database_privilege(current_database(),'TEMP'),
                has_database_privilege(current_database(),'CREATE')
                FROM pg_roles WHERE rolname=current_user
            """).one()
            assert row == (
                cfg.database,
                f"{cfg.database}_{purpose}",
                "17.12",
                False,
                False,
                False,
                False,
                purpose == "migration",
                False,
                False,
            )
            if purpose == "runtime":
                assert conn.exec_driver_sql("SELECT row_security_active('workspaces')").scalar()
                assert not conn.exec_driver_sql(
                    "SELECT has_table_privilege('owners','SELECT')"
                ).scalar()
        wrong = "a2md_dev" if profile == "test" else "a2md_test"
        with pytest.raises(
            psycopg.OperationalError, match="permission denied for database|no pg_hba.conf entry"
        ):
            with psycopg.connect(
                host="127.0.0.1",
                port=55432,
                connect_timeout=2,
                dbname=wrong,
                user=f"{cfg.database}_{purpose}",
                password=cfg.credential(purpose).get_secret_value(),
            ):
                pytest.fail("cross-database access")
    finally:
        engine.dispose()


@pytest.mark.parametrize(
    "statement",
    [
        "SELECT * FROM owners",
        "CREATE TABLE public.forbidden(id int)",
        "CREATE TEMP TABLE forbidden(id int)",
        "SET ROLE a2md_test_migration",
        "UPDATE alembic_version SET version_num=version_num",
    ],
)
def test_denied_runtime_operations(db, statement):
    with pytest.raises(ProgrammingError) as error, db.engine.begin() as conn:
        conn.exec_driver_sql(statement)
    assert error.value.orig.sqlstate == "42501"


def test_commit_and_owner_scope(db, owners):
    a, b = owners
    one, two = Workspaces(db, a), Workspaces(db, b)
    first, new = one.initialize()
    second, other_new = two.initialize()
    assert new and other_new and first.id != second.id
    assert first.created_at.utcoffset().total_seconds() == 0
    assert one.get(first.id).owner_id == a
    assert two.get(second.id).owner_id == b
    assert two.get(first.id) is None and one.get(second.id) is None
    again, new = one.initialize()
    assert not new and again.id == first.id


def test_rollback_and_constraints(db, migration):
    owner = synthetic(migration)
    with pytest.raises(RuntimeError, match="abort"), db.transaction(owner) as s:
        s.add(Workspace(owner_id=owner))
        s.flush()
        raise RuntimeError("abort")
    repo = Workspaces(db, owner)
    assert repo.initialize()[1]
    with pytest.raises(IntegrityError) as duplicate, db.transaction(owner) as s:
        s.add(Workspace(owner_id=owner))
    assert duplicate.value.orig.sqlstate == "23505"
    missing = uuid4()
    with pytest.raises(IntegrityError) as foreign:
        Workspaces(db, missing).initialize()
    assert foreign.value.orig.sqlstate == "23503"
    with pytest.raises(IntegrityError) as repeated, Session(migration) as s, s.begin():
        subject = s.get(Owner, owner).subject
        s.add(Owner(subject=subject, display_name="Repeated"))
    assert repeated.value.orig.sqlstate == "23505"


def test_fresh_connection_without_context(settings):
    database = Database(settings)
    try:
        with database.engine.connect() as c:
            assert (
                c.exec_driver_sql("SELECT current_setting('a2md.owner_id',true)").scalar() is None
            )
            assert not c.exec_driver_sql("SELECT * FROM workspaces").all()
    finally:
        database.close()


def test_pool_reuse_after_rollback(db, owners):
    a, b = owners
    pids = set()
    for owner in (a, b, a, b):
        Workspaces(db, owner).initialize()
        with pytest.raises(RuntimeError), db.transaction(owner) as s:
            pids.add(s.scalar(text("SELECT pg_backend_pid()")))
            assert s.scalar(text("SHOW transaction_isolation")) == "read committed"
            assert s.scalars(select(Workspace.owner_id)).all() == [owner]
            raise RuntimeError
        with db.engine.begin() as conn:
            pids.add(conn.exec_driver_sql("SELECT pg_backend_pid()").scalar())
            assert not conn.exec_driver_sql("SELECT * FROM workspaces").all()
            conn.exec_driver_sql("SELECT set_config('a2md.owner_id','invalid',true)")
            assert not conn.exec_driver_sql("SELECT * FROM workspaces").all()
    assert len(pids) == 1
    assert db.engine.pool.checkedout() == 0


def test_pool_bound(db):
    with db.engine.connect(), pytest.raises(TimeoutError):
        db.engine.connect()
    assert db.engine.pool.checkedout() == 0


@pytest.mark.parametrize(
    "command",
    [
        "INSERT INTO workspaces(owner_id) VALUES (:other)",
        "UPDATE workspaces SET owner_id=:other",
        "UPDATE workspaces SET owner_id=:me WHERE owner_id=:other",
        "DELETE FROM workspaces WHERE owner_id=:other",
    ],
)
def test_cross_owner_writes(db, owners, migration, command):
    a, b = owners
    mine = Workspaces(db, a).initialize()[0]
    other = Workspaces(db, b).initialize()[0]
    target = synthetic(migration) if command.startswith("INSERT") else b
    with pytest.raises(ProgrammingError) as denied, db.transaction(a) as s:
        s.execute(text(command), {"other": target, "me": a})
    assert denied.value.orig.sqlstate == "42501"
    if command.startswith("INSERT"):
        assert "row-level security" in str(denied.value.orig)
    assert Workspaces(db, a).get(mine.id)
    assert Workspaces(db, b).get(other.id)


@pytest.mark.parametrize("context", [None, "invalid"])
def test_no_context_insert(db, migration, context):
    fresh = synthetic(migration)
    with pytest.raises(ProgrammingError) as denied, db.engine.begin() as c:
        if context:
            c.execute(text("SELECT set_config('a2md.owner_id', :v, true)"), {"v": context})
        c.execute(text("INSERT INTO workspaces(owner_id) VALUES (:owner)"), {"owner": fresh})
    assert denied.value.orig.sqlstate == "42501"


def test_concurrent_initialization(settings, migration):
    owner = synthetic(migration)
    db = Database(settings.model_copy(update={"pool_size": 4}))
    barrier = Barrier(4)

    def initialize(_):
        barrier.wait(timeout=5)
        return Workspaces(db, owner).initialize()

    try:
        with ThreadPoolExecutor(4) as workers:
            rows = list(workers.map(initialize, range(4)))
        assert sum(new for _, new in rows) == 1
        assert len({workspace.id for workspace, _ in rows}) == 1
        with db.transaction(owner) as session:
            assert len(session.scalars(select(Workspace)).all()) == 1
    finally:
        db.close()


@pytest.mark.anyio
async def test_database_readiness(settings, anyio_backend):
    app = create_app(settings)
    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://test.invalid") as http,
    ):
        response = await http.get("/api/v1/health/ready")
        assert response.status_code == 200
        assert response.json() == {"status": "ready"}
        assert response.headers["X-Request-ID"]
    assert app.state.db is None


@pytest.fixture
def anyio_backend():
    return "asyncio"


def test_scope_and_credential_safety(db, settings):
    assert settings.credential("runtime") != settings.credential("migration")
    secret = settings.credential("runtime")
    for value in (str(secret), repr(secret), str(db.engine.url), repr(settings)):
        assert secret.get_secret_value() not in value
    with pytest.raises(ValueError), db.transaction(None):
        pytest.fail("Missing owner accepted")
    with db.engine.connect() as conn:
        assert conn.exec_driver_sql("SHOW statement_timeout").scalar_one() == "2s"
        assert conn.exec_driver_sql("SELECT current_setting('TimeZone')").scalar_one() == "UTC"


def test_denied_workspace_policy_definitions(migration):
    with migration.connect() as conn:
        rows = conn.exec_driver_sql("""
            SELECT cmd, qual, with_check FROM pg_policies
            WHERE schemaname='public' AND tablename='workspaces'
              AND cmd IN ('UPDATE','DELETE')
        """)
        assert set(rows) == {("UPDATE", "false", "false"), ("DELETE", "false", None)}

"""Local database connections. No engines or credentials are loaded on import."""

from contextlib import contextmanager
from typing import Literal
from uuid import UUID

import psycopg
from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import NullPool

from a2md.config import Settings


def database_engine(
    settings: Settings, purpose: Literal["runtime", "migration", "identity", "worker"] = "runtime"
):
    role = f"{settings.database}_{purpose}"
    timeout = settings.timeout_seconds

    def connect():
        try:
            password = settings.credential(purpose)
            marker = (settings.credential_dir / "cluster").read_text().strip()
        except OSError, ValueError:
            raise SQLAlchemyError("Database configuration unavailable") from None
        if not marker.startswith("a2md_"):
            raise SQLAlchemyError("Invalid cluster marker")
        conn = psycopg.connect(
            host=settings.postgres_host,
            hostaddr=settings.postgres_host,
            port=settings.postgres_port,
            dbname=settings.database,
            user=role,
            password=password.get_secret_value(),
            connect_timeout=timeout,
            options=f"-c timezone=UTC -c statement_timeout={timeout * 1000} -c search_path=public",
        )
        try:
            with conn.transaction():
                identity = conn.execute(
                    "SELECT current_database(), current_user, current_setting('cluster_name')"
                ).fetchone()
                if identity != (settings.database, role, marker):
                    raise SQLAlchemyError("Unexpected local PostgreSQL identity")
        except BaseException:
            conn.close()
            raise
        return conn

    pool = (
        dict(poolclass=NullPool)
        if purpose == "migration"
        else dict(
            pool_size=settings.pool_size, max_overflow=0, pool_timeout=timeout, pool_pre_ping=True
        )
    )
    return create_engine(
        "postgresql+psycopg://",
        creator=connect,
        hide_parameters=True,
        isolation_level="READ COMMITTED",
        **pool,
    )


class Database:
    def __init__(self, settings: Settings):
        self.engine = database_engine(settings)
        self.identity = database_engine(settings, "identity")
        self.sessions = sessionmaker(self.engine, expire_on_commit=False)

    @contextmanager
    def transaction(self, owner: UUID):
        if not isinstance(owner, UUID):
            raise ValueError("Trusted owner UUID required")
        with self.sessions.begin() as session:
            session.execute(
                text("SELECT set_config('a2md.owner_id', :owner, true)"), {"owner": str(owner)}
            )
            yield session

    def ready(self) -> bool:
        try:
            with self.engine.connect() as conn:
                # Resolve the actual columns and SELECT grant without loading any rows.
                conn.exec_driver_sql("SELECT id, owner_id, created_at FROM workspaces LIMIT 0")
                result = conn.exec_driver_sql("""
                    SELECT version_num = '0004'
                       AND row_security_active('public.operations')
                       AND has_table_privilege('operations','SELECT')
                       AND to_regclass('public.work_items') IS NOT NULL
                       AND has_function_privilege('admit_checksum(text,text,text)','EXECUTE')
                       AND to_regclass('public.owners') IS NOT NULL
                       AND row_security_active('public.workspaces')
                       AND row_security_active('public.artifacts')
                       AND has_table_privilege('artifacts','SELECT')
                       AND has_column_privilege('public.workspaces','owner_id','INSERT')
                    FROM public.alembic_version
                """)
                if result.scalar_one() is not True:
                    return False
            with self.identity.connect() as conn:
                conn.exec_driver_sql("""
                    SELECT o.enabled, o.display_name, i.verifier, s.verifier, s.revoked_at
                    FROM owners o JOIN invitations i ON i.owner_id=o.id
                    JOIN app_sessions s ON s.invitation_id=i.id AND s.owner_id=o.id
                    WHERE false
                """)
                return (
                    conn.exec_driver_sql("""
                    SELECT has_table_privilege('app_sessions','INSERT')
                       AND has_column_privilege('app_sessions','revoked_at','UPDATE')
                """).scalar_one()
                    is True
                )
        except SQLAlchemyError, OSError, ValueError, RuntimeError:
            return False

    def close(self):
        self.engine.dispose()
        self.identity.dispose()

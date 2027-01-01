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


def database_engine(settings: Settings, purpose: Literal["runtime", "migration"] = "runtime"):
    role = f"{settings.database}_{purpose}"
    timeout = settings.timeout_seconds

    def connect():
        password = settings.credential(purpose)
        marker = (settings.credential_dir / "cluster").read_text().strip()
        if not marker.startswith("a2md_"):
            raise ValueError("Invalid cluster marker")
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
                    raise RuntimeError("Unexpected local PostgreSQL identity")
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
                    SELECT version_num = '0001'
                       AND to_regclass('public.owners') IS NOT NULL
                       AND row_security_active('public.workspaces')
                       AND has_column_privilege('public.workspaces','owner_id','INSERT')
                    FROM public.alembic_version
                """)
                return result.scalar_one() is True
        except SQLAlchemyError, OSError, ValueError, RuntimeError:
            return False

    def close(self):
        self.engine.dispose()

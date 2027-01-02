"""One local synthetic lane. Internal scheduling fields stay outside API views."""

from hashlib import sha256
from typing import Literal
from uuid import UUID

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    Table,
    Text,
    UniqueConstraint,
    Uuid,
    select,
    text,
)

from a2md.workspaces import Base

type Fixture = Literal["alpha", "beta"]

operations = Table(
    "operations",
    Base.metadata,
    Column("id", Uuid, primary_key=True, server_default=text("gen_random_uuid()")),
    Column("owner_id", Uuid, ForeignKey("workspaces.owner_id"), nullable=False),
    Column("kind", Text, nullable=False),
    Column("fixture", Text, nullable=False),
    Column("key_hash", Text, nullable=False),
    Column("fingerprint", Text, nullable=False),
    Column("state", Text, nullable=False),
    Column(
        "created_at",
        DateTime(timezone=True),
        server_default=text("clock_timestamp()"),
        nullable=False,
    ),
    Column("completed_at", DateTime(timezone=True)),
    Column("result", Text),
    Column("failure", Text),
    UniqueConstraint("owner_id", "kind", "key_hash"),
    UniqueConstraint("id", "owner_id"),
)
work_items = Table(
    "work_items",
    Base.metadata,
    Column("id", Uuid, primary_key=True, server_default=text("gen_random_uuid()")),
    Column("owner_id", Uuid, nullable=False),
    Column("operation_id", Uuid, nullable=False, unique=True),
    Column(
        "available_at",
        DateTime(timezone=True),
        server_default=text("clock_timestamp()"),
        nullable=False,
    ),
    Column("generation", Integer, nullable=False, server_default=text("0")),
    Column("claim_id", Uuid),
    Column("lease_until", DateTime(timezone=True)),
    Column("last_claim", DateTime(timezone=True)),
    Column("done", Boolean, nullable=False, server_default=text("false")),
    ForeignKeyConstraint(["operation_id", "owner_id"], ["operations.id", "operations.owner_id"]),
    Index("eligible", "available_at", "owner_id", postgresql_where=text("NOT done")),
    Index("turns", "owner_id", "last_claim"),
    Index("active_owner", "owner_id", unique=True, postgresql_where=text("claim_id IS NOT NULL")),
)


def admit(session, fixture: Fixture, key: str):
    return session.execute(
        text("SELECT * FROM admit_checksum(:fixture,:key,:fingerprint)"),
        dict(
            fixture=fixture,
            key=sha256(key.encode()).hexdigest(),
            fingerprint=sha256(f"synthetic_checksum:v1:{fixture}".encode()).hexdigest(),
        ),
    ).one()


def status(session, owner: UUID, uid: UUID):
    c = operations.c
    return (
        session.execute(
            select(
                c.id.label("operation_id"),
                c.kind,
                c.state,
                c.created_at,
                c.completed_at,
                c.result,
                c.failure,
            ).where(c.owner_id == owner, c.id == uid)
        )
        .mappings()
        .first()
    )

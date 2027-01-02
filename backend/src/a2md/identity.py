"""The local invitation adapter. Its principal is the workspace authorization boundary."""

import hashlib
import hmac
import re
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    UniqueConstraint,
    func,
    insert,
    select,
    text,
    update,
)
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Mapped, mapped_column

from a2md.workspaces import Base, Owner


class TokenColumns:
    id: Mapped[UUID] = mapped_column(primary_key=True)
    verifier: Mapped[bytes] = mapped_column(unique=True)
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Invitation(TokenColumns, Base):
    __tablename__ = "invitations"
    owner_id: Mapped[UUID] = mapped_column(ForeignKey("owners.id"))
    __table_args__ = (
        UniqueConstraint("id", "owner_id"),
        Index(
            "one_current_invite",
            "owner_id",
            unique=True,
            postgresql_where=text("revoked_at IS NULL"),
        ),
        CheckConstraint("octet_length(verifier) = 32"),
        CheckConstraint("expires_at > issued_at"),
    )


class AppSession(TokenColumns, Base):
    __tablename__ = "app_sessions"
    owner_id: Mapped[UUID]
    invitation_id: Mapped[UUID]
    __table_args__ = (
        ForeignKeyConstraint(
            ["invitation_id", "owner_id"], ["invitations.id", "invitations.owner_id"]
        ),
        CheckConstraint("octet_length(verifier) = 32"),
        CheckConstraint("expires_at > issued_at"),
    )


@dataclass(frozen=True)
class Principal:
    owner_id: UUID
    display_name: str


class InvalidCredential(Exception):
    """All credential and session denials have the same public outcome."""


def fresh_token() -> tuple[UUID, str]:
    selector = uuid4()
    return selector, f"{selector.hex}.{secrets.token_urlsafe(32)}"


def verifier(kind: str, value: str) -> bytes:
    return hashlib.sha256(f"a2md:{kind}:{value}".encode()).digest()


def csrf_proof(token: str) -> str:
    return hmac.digest(token.encode(), b"a2md:csrf:v1", "sha256").hex()


def selector(value: str) -> UUID:
    if not re.fullmatch(r"[a-f0-9]{32}\.[A-Za-z0-9_-]{43}", value):
        raise InvalidCredential
    return UUID(hex=value[:32])


def check(row, kind, value):
    expected = row.verifier if row else bytes(32)
    if not hmac.compare_digest(expected, verifier(kind, value)) or not row:
        raise InvalidCredential
    return Principal(row.owner_id, row.display_name)


class LocalIdentity:
    def __init__(self, engine: Engine):
        self.engine = engine

    def login(self, code: str, hours: int, previous: str | None = None) -> tuple[Principal, str]:
        invite = selector(code)
        with self.engine.begin() as conn:
            row = conn.execute(
                select(Invitation.owner_id, Owner.display_name, Invitation.verifier)
                .join(Owner, Owner.id == Invitation.owner_id)
                .where(
                    Invitation.id == invite,
                    Owner.enabled,
                    Invitation.revoked_at.is_(None),
                    Invitation.expires_at > func.now(),
                )
            ).first()
            principal = check(row, "invitation", code)
            if previous:
                conn.execute(
                    update(AppSession)
                    .where(
                        AppSession.verifier == verifier("session", previous),
                        AppSession.revoked_at.is_(None),
                    )
                    .values(revoked_at=func.now())
                )
            session_id, token = fresh_token()
            conn.execute(
                insert(AppSession).values(
                    id=session_id,
                    owner_id=principal.owner_id,
                    invitation_id=invite,
                    verifier=verifier("session", token),
                    expires_at=func.now() + timedelta(hours=hours),
                )
            )
            return principal, token

    def authenticate(self, token: str) -> Principal:
        session_id = selector(token)
        with self.engine.connect() as conn:
            row = conn.execute(
                select(AppSession.owner_id, Owner.display_name, AppSession.verifier)
                .join(Invitation, Invitation.id == AppSession.invitation_id)
                .join(Owner, Owner.id == AppSession.owner_id)
                .where(
                    AppSession.id == session_id,
                    Owner.enabled,
                    AppSession.revoked_at.is_(None),
                    AppSession.expires_at > func.now(),
                    Invitation.revoked_at.is_(None),
                    Invitation.expires_at > func.now(),
                )
            ).first()
            return check(row, "session", token)

    def logout(self, token: str):
        with self.engine.begin() as conn:
            conn.execute(
                update(AppSession)
                .where(
                    AppSession.id == selector(token),
                    AppSession.verifier == verifier("session", token),
                    AppSession.revoked_at.is_(None),
                )
                .values(revoked_at=func.now())
            )

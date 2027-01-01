"""Private artifact metadata. The runtime login has read-only RLS access."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import BigInteger, DateTime, ForeignKey, Index, Text, func, select
from sqlalchemy.orm import Mapped, mapped_column

from a2md.workspaces import Base


class Artifact(Base):
    __tablename__ = "artifacts"
    __table_args__ = (Index("artifact_owner", "owner_id"),)
    id: Mapped[UUID] = mapped_column(primary_key=True)
    owner_id: Mapped[UUID] = mapped_column(ForeignKey("workspaces.owner_id"))
    storage_key: Mapped[str] = mapped_column(Text, unique=True)
    byte_size: Mapped[int]
    sha256: Mapped[str] = mapped_column(Text)
    media_type: Mapped[str] = mapped_column(Text)
    state: Mapped[str] = mapped_column(Text)
    inode: Mapped[int | None] = mapped_column(BigInteger)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    physical_free: Mapped[int] = mapped_column(BigInteger)
    physical_level: Mapped[str] = mapped_column(Text)
    managed_level: Mapped[str] = mapped_column(Text)


def lookup(db, owner: UUID, artifact_id: UUID):
    with db.transaction(owner) as session:
        return session.scalar(
            select(Artifact).where(
                Artifact.owner_id == owner,
                Artifact.id == artifact_id,
                Artifact.state.in_(("available", "invalid")),
            )
        )

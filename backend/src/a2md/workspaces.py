"""Private workspace storage. Owner IDs come from trusted server context."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, ForeignKey, String, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from a2md.database import Database


class Base(DeclarativeBase):
    pass


class Owner(Base):
    __tablename__ = "owners"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    enabled: Mapped[bool] = mapped_column(server_default="false")
    subject: Mapped[str] = mapped_column(String(128), unique=True)
    display_name: Mapped[str] = mapped_column(String(128))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Workspace(Base):
    __tablename__ = "workspaces"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    owner_id: Mapped[UUID] = mapped_column(ForeignKey("owners.id"), unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Workspaces:
    def __init__(self, db: Database, owner: UUID):
        self.db = db
        self.owner = owner

    def current(self) -> Workspace | None:
        with self.db.transaction(self.owner) as session:
            return session.scalar(select(Workspace).where(Workspace.owner_id == self.owner))

    def get(self, workspace_id: UUID) -> Workspace | None:
        with self.db.transaction(self.owner) as session:
            return session.scalar(
                select(Workspace).where(
                    Workspace.owner_id == self.owner, Workspace.id == workspace_id
                )
            )

    def initialize(self) -> tuple[Workspace, bool]:
        with self.db.transaction(self.owner) as session:
            created = session.scalar(
                insert(Workspace)
                .values(owner_id=self.owner)
                .on_conflict_do_nothing(index_elements=[Workspace.owner_id])
                .returning(Workspace)
            )
            if created is not None:
                return created, True
            # A new READ COMMITTED statement sees the concurrent winner after conflict.
            existing = session.scalars(
                select(Workspace).where(Workspace.owner_id == self.owner)
            ).one()
            return existing, False

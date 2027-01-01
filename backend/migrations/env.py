"""Online migrations only, using the profile-specific non-runtime login."""

from alembic import context

from a2md import artifacts, identity, operations  # noqa: F401 -- register private table metadata
from a2md.config import Settings
from a2md.database import database_engine
from a2md.workspaces import Base

settings = Settings()
engine = database_engine(settings, "migration")
try:
    with engine.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=Base.metadata,
            compare_type=True,
            compare_server_default=True,
        )
        with context.begin_transaction():
            context.run_migrations()
finally:
    engine.dispose()

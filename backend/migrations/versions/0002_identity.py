"""Local invitation authorization and protected server sessions."""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"


def token_columns():
    return [
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("verifier", sa.LargeBinary(), nullable=False, unique=True),
        sa.Column(
            "issued_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True)),
        sa.CheckConstraint("octet_length(verifier) = 32"),
        sa.CheckConstraint("expires_at > issued_at"),
    ]


def upgrade():
    db = op.get_bind().scalar(sa.text("SELECT current_database()"))
    if db not in {"a2md_dev", "a2md_test"}:
        raise RuntimeError("Unexpected database")
    role = db + "_identity"
    op.add_column(
        "owners", sa.Column("enabled", sa.Boolean(), server_default=sa.false(), nullable=False)
    )
    op.create_table(
        "invitations",
        *token_columns(),
        sa.Column("owner_id", sa.Uuid(), sa.ForeignKey("owners.id"), nullable=False),
        sa.UniqueConstraint("id", "owner_id"),
    )
    op.create_index(
        "one_current_invite",
        "invitations",
        ["owner_id"],
        unique=True,
        postgresql_where=sa.text("revoked_at IS NULL"),
    )
    op.create_table(
        "app_sessions",
        *token_columns(),
        sa.Column("owner_id", sa.Uuid(), nullable=False),
        sa.Column("invitation_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(
            ["invitation_id", "owner_id"], ["invitations.id", "invitations.owner_id"]
        ),
    )
    op.execute("REVOKE ALL ON invitations, app_sessions FROM PUBLIC")
    op.execute(f"GRANT SELECT (id,display_name,enabled) ON owners TO {role}")
    op.execute(f"GRANT SELECT ON invitations TO {role}")
    op.execute(f"GRANT SELECT, INSERT, UPDATE (revoked_at) ON app_sessions TO {role}")


def downgrade():
    raise RuntimeError(
        "Identity history is forward-only. Restore a coordinated backup if required."
    )

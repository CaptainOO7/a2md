"""Synthetic registration intent and immutable private artifacts."""

import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"


def upgrade():
    db = op.get_bind().scalar(sa.text("SELECT current_database()"))
    if db not in {"a2md_dev", "a2md_test"}:
        raise RuntimeError("Unexpected database")
    op.create_table(
        "artifacts",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("owner_id", sa.Uuid(), sa.ForeignKey("workspaces.owner_id"), nullable=False),
        sa.Column("storage_key", sa.Text(), unique=True, nullable=False),
        sa.Column("byte_size", sa.Integer(), nullable=False),
        sa.Column("sha256", sa.Text(), nullable=False),
        sa.Column("media_type", sa.Text(), nullable=False),
        sa.Column("state", sa.Text(), nullable=False),
        sa.Column("inode", sa.BigInteger()),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("published_at", sa.DateTime(timezone=True)),
        sa.Column("physical_free", sa.BigInteger(), nullable=False),
        sa.Column("physical_level", sa.Text(), nullable=False),
        sa.Column("managed_level", sa.Text(), nullable=False),
        sa.CheckConstraint("storage_key = replace(id::text,'-','')"),
        sa.CheckConstraint("byte_size BETWEEN 1 AND 1048576"),
        sa.CheckConstraint("sha256 ~ '^[0-9a-f]{64}$'"),
        sa.CheckConstraint("media_type='application/octet-stream'"),
        sa.CheckConstraint("state IN ('reserved','available','invalid','released','blocked')"),
        sa.CheckConstraint("(state IN ('available','invalid')) = (published_at IS NOT NULL)"),
        sa.CheckConstraint("published_at IS NULL OR inode IS NOT NULL"),
    )
    op.create_index("artifact_owner", "artifacts", ["owner_id"])
    op.execute("ALTER TABLE artifacts ENABLE ROW LEVEL SECURITY")
    role = db + "_runtime"
    op.execute("REVOKE ALL ON artifacts FROM PUBLIC")
    op.execute(f"GRANT SELECT ON artifacts TO {role}")
    op.execute(
        f"CREATE POLICY artifact_read ON artifacts FOR SELECT TO {role} "
        "USING (owner_id::text = current_setting('a2md.owner_id', true) "
        "AND state IN ('available','invalid'))"
    )


def downgrade():
    raise RuntimeError("Restore a coordinated backup to preserve registered artifacts")

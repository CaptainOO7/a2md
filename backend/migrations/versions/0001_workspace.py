"""Owner identities and private workspaces."""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None


def upgrade():
    db = op.get_bind().scalar(sa.text("SELECT current_database()"))
    if db not in {"a2md_dev", "a2md_test"}:
        raise RuntimeError("Unexpected database")
    role = db + "_runtime"
    op.create_table(
        "owners",
        sa.Column("id", sa.Uuid(), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("subject", sa.String(128), nullable=False, unique=True),
        sa.Column("display_name", sa.String(128), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_table(
        "workspaces",
        sa.Column("id", sa.Uuid(), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("owner_id", sa.Uuid(), sa.ForeignKey("owners.id"), nullable=False, unique=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.execute("ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY")
    predicate = "owner_id::text = current_setting('a2md.owner_id', true)"
    op.execute(f"CREATE POLICY own_read ON workspaces FOR SELECT TO {role} USING ({predicate})")
    op.execute(
        f"CREATE POLICY own_create ON workspaces FOR INSERT TO {role} WITH CHECK ({predicate})"
    )
    # Neither owner nor workspace metadata can be edited at this increment.
    op.execute(
        f"CREATE POLICY no_update ON workspaces FOR UPDATE TO {role} "
        "USING (false) WITH CHECK (false)"
    )
    op.execute(f"CREATE POLICY no_delete ON workspaces FOR DELETE TO {role} USING (false)")
    op.execute(f"GRANT SELECT, INSERT (owner_id) ON workspaces TO {role}")
    op.execute(f"GRANT SELECT ON alembic_version TO {role}")


def downgrade():
    conn = op.get_bind()
    if conn.scalar(sa.text("SELECT current_database()")) != "a2md_test":
        raise RuntimeError("Downgrade limited to dedicated empty test database")
    op.execute("LOCK TABLE owners, workspaces IN ACCESS EXCLUSIVE MODE")
    if conn.scalar(sa.text("SELECT EXISTS (SELECT FROM owners)")):
        raise RuntimeError("Refusing to remove populated test tables")
    op.drop_table("workspaces")
    op.drop_table("owners")

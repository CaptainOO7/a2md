"""Restricted local provisioning. Never print a secret or accept one on argv."""

import argparse
import os
import re
from datetime import timedelta

from sqlalchemy import func, insert, select, update
from sqlalchemy.dialects.postgresql import insert as pg_insert

from a2md.config import Settings
from a2md.database import database_engine
from a2md.identity import Invitation, fresh_token, verifier
from a2md.workspaces import Owner


def provision(conn, action, label):
    if action not in {"issue", "rotate", "revoke", "disable"} or not re.fullmatch(
        "[a-z0-9_-]{1,48}", label
    ):
        raise ValueError("Invalid local operation or synthetic label")
    subject = "local:" + label
    if action == "issue":
        conn.execute(
            pg_insert(Owner)
            .values(subject=subject, display_name=label, enabled=True)
            .on_conflict_do_nothing(index_elements=[Owner.subject])
        )
    row = conn.execute(
        select(Owner.id, Owner.enabled).where(Owner.subject == subject).with_for_update()
    ).first()
    if not row or not row.enabled:
        raise ValueError("Synthetic owner unavailable")
    active = (Invitation.owner_id == row.id, Invitation.revoked_at.is_(None))
    if action == "issue" and conn.scalar(select(Invitation.id).where(*active)):
        raise ValueError("Use rotate to replace the current credential")
    if action != "issue":
        conn.execute(update(Invitation).where(*active).values(revoked_at=func.now()))
    if action == "disable":
        conn.execute(update(Owner).where(Owner.id == row.id).values(enabled=False))
    if action in {"disable", "revoke"}:
        return None
    key, code = fresh_token()
    conn.execute(
        insert(Invitation).values(
            id=key,
            owner_id=row.id,
            verifier=verifier("invitation", code),
            expires_at=func.now() + timedelta(days=30),
        )
    )
    return code


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["issue", "rotate", "revoke", "disable"])
    parser.add_argument("label")
    args = parser.parse_args()
    settings = Settings()
    root = settings.credential_dir
    if root.is_symlink() or root.stat().st_mode & 0o077:
        parser.error("Private local directory required")
    engine = database_engine(settings, "migration")
    try:
        with engine.begin() as conn:
            code = provision(conn, args.action, args.label)
            if code:
                path = root / f"{settings.profile}-{args.label}-{code[:32]}.invite"
                with path.open("x") as f:
                    f.write(code + "\n")
        if code:
            print("Credential written to", path.name)
        else:
            print("Authorization updated")
    except ValueError as exc:
        parser.error(str(exc))
    finally:
        engine.dispose()


if __name__ == "__main__":
    os.umask(0o077)
    main()

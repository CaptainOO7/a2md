"""Local administration only. No caller-provided files, content or destinations."""

import argparse
import hashlib
import os
from uuid import uuid4

from sqlalchemy import func, select, update
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from a2md import storage
from a2md.artifacts import Artifact
from a2md.config import Settings
from a2md.database import database_engine
from a2md.storage import MIB, UnsafeStorage, checked, key, require, root
from a2md.workspaces import Owner, Workspace

PROFILE_LIMIT = 32 * MIB
OWNER_LIMIT = 16 * MIB
FREE_FLOOR = 10 * 1024 * MIB
SIZE = 65536


class AdmissionError(Exception):
    pass


def fixture(size=SIZE):
    if not 1 <= size <= MIB:
        raise AdmissionError("fixture_size")
    return (bytes(range(256)) * ((size + 255) // 256))[:size]


def level(used, total):
    if 100 * used >= 90 * total:
        return "critical"
    return "warning" if 100 * used >= 75 * total else "normal"


def capacity(directory):
    v = os.fstatvfs(directory)
    free = v.f_bavail * v.f_frsize
    # Report at least the utilization shown by df, including unavailable blocks.
    used = v.f_blocks - v.f_bfree
    return free, level(used, used + v.f_bavail)


def admit(
    size,
    retained,
    owner,
    reserved,
    free,
    physical,
    *,
    synthetic=False,
    profile_limit=PROFILE_LIMIT,
    owner_limit=OWNER_LIMIT,
    floor=FREE_FLOOR,
):
    if not synthetic or physical not in {"normal", "warning", "critical"}:
        raise AdmissionError("ordinary_admission_disabled")
    if not 1 <= size <= MIB:
        raise AdmissionError("fixture_size")
    if owner + size > min(owner_limit, OWNER_LIMIT):
        raise AdmissionError("owner_capacity")
    limit = min(profile_limit, PROFILE_LIMIT)
    if retained + size > limit or level(retained, PROFILE_LIMIT) == "critical":
        raise AdmissionError("managed_capacity")
    if free - reserved - ((size + 4095) // 4096) * 4096 < max(floor, FREE_FLOOR):
        raise AdmissionError("physical_reserve")
    return level(retained + size, PROFILE_LIMIT)


def reserve(engine, directory, label, data, **limits):
    uid = uuid4()
    with Session(engine, expire_on_commit=False) as session, session.begin():
        session.connection().exec_driver_sql("LOCK TABLE artifacts IN SHARE ROW EXCLUSIVE MODE")
        owner = session.scalar(
            select(Owner.id).join(Workspace).where(Owner.enabled, Owner.subject == "local:" + label)
        )
        if not owner:
            raise AdmissionError("authorized_workspace_required")
        total = func.sum(Artifact.byte_size)
        used, mine, pending = session.execute(
            select(
                total,
                total.filter(Artifact.owner_id == owner),
                total.filter(Artifact.state == "reserved"),
            ).where(Artifact.state != "released")
        ).one()
        free, physical = capacity(directory)
        managed = admit(
            len(data), used or 0, mine or 0, pending or 0, free, physical, synthetic=True, **limits
        )
        row = Artifact(
            id=uid,
            owner_id=owner,
            storage_key=uid.hex,
            byte_size=len(data),
            sha256=hashlib.sha256(data).hexdigest(),
            media_type="application/octet-stream",
            state="reserved",
            physical_free=free,
            physical_level=physical,
            managed_level=managed,
        )
        session.add(row)
    return row


def verify_target(settings, engine):
    with engine.connect() as c:
        actual = c.exec_driver_sql(
            "SELECT current_database(), current_user, current_setting('cluster_name')"
        ).one()
        marker = (settings.credential_dir / "cluster").read_text().strip()
        require(actual == (settings.database, settings.database + "_migration", marker))


def transition(engine, row, **values):
    require(set(values) in ({"inode"}, {"state"}, {"state", "published_at"}))
    with engine.begin() as c:
        result = c.execute(
            update(Artifact)
            .where(
                Artifact.id == row.id,
                Artifact.owner_id == row.owner_id,
                Artifact.state == row.state,
            )
            .values(**values)
        )
        require(result.rowcount == 1)


def accept(engine, directory, row):
    with checked(directory, row) as f:
        storage.flush(f.fileno())
        os.fsync(directory)
        transition(engine, row, state="available", published_at=func.now())


def register(settings, engine, label, size=SIZE, *, checkpoint=lambda point: None, **limits):
    data = fixture(size)
    with root(settings, exclusive=True) as directory:
        verify_target(settings, engine)
        row = reserve(engine, directory, label, data, **limits)
        checkpoint("intent")
        with os.fdopen(
            os.open(key(row, True), storage.CREATE, 0o600, dir_fd=directory), "wb", 0
        ) as f:
            row.inode = storage.private(f.fileno()).st_ino
            transition(engine, row, inode=row.inode)
            half = len(data) // 2
            require(f.write(data[:half]) == half)
            checkpoint("partial")
            require(f.write(data[half:]) == len(data) - half)
            os.fchmod(f.fileno(), 0o400)
            storage.flush(f.fileno())
        os.fsync(directory)
        checkpoint("staged")
        storage.publish(directory, row)
        checkpoint("published")
        accept(engine, directory, row)
        checkpoint("accepted")
        return row.id


def present(directory, name):
    try:
        return os.stat(name, dir_fd=directory, follow_symlinks=False)
    except FileNotFoundError:
        return None


def reconcile(engine, directory, row):
    dest = present(directory, key(row))
    if row.state == "available":
        try:
            with checked(directory, row):
                return "available"
        except FileNotFoundError, UnsafeStorage:
            transition(engine, row, state="invalid")
            return "invalid"
    part = key(row, True)
    stage = present(directory, part)
    if dest is not None:
        require(stage is None)
        accept(engine, directory, row)
        return "available"
    if stage is not None:
        require(stage.st_ino == row.inode)
        try:
            with checked(directory, row, True):
                pass
        except UnsafeStorage:
            # Only the exact single-link file created by this intent may be removed.
            with os.fdopen(os.open(part, storage.READ, dir_fd=directory), "rb") as f:
                info = storage.private(f.fileno())
                require(info.st_ino == row.inode and info.st_size <= row.byte_size)
                require(present(directory, part).st_ino == info.st_ino)
                os.unlink(part, dir_fd=directory)
        else:
            storage.publish(directory, row)
            accept(engine, directory, row)
            return "available"
    os.fsync(directory)
    transition(engine, row, state="released")
    return "released"


def recover(settings, engine):
    counts = {}
    with root(settings, exclusive=True) as directory:
        verify_target(settings, engine)
        with Session(engine) as session:
            rows = session.scalars(
                select(Artifact).where(Artifact.state.in_(("reserved", "available")))
            ).all()
        for row in rows:
            try:
                state = reconcile(engine, directory, row)
            except UnsafeStorage:
                state = "blocked" if row.state == "reserved" else "invalid"
                transition(engine, row, state=state)
            counts[state] = counts.get(state, 0) + 1
    return counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["init", "register", "recover", "status"])
    parser.add_argument("label", nargs="?")
    args = parser.parse_args()
    if (args.action == "register") != bool(args.label):
        parser.error("Only register requires a synthetic owner label")
    cfg = Settings()
    engine = database_engine(cfg, "migration")
    try:
        if args.action == "init":
            with engine.connect() as c:
                require(c.scalar(select(Artifact.id).limit(1)) is None)
            with root(cfg, initialize=True):
                print("Storage initialized")
        elif args.action == "register":
            print(register(cfg, engine, args.label))
        elif args.action == "recover":
            print(recover(cfg, engine))
        else:
            with root(cfg) as directory, engine.connect() as c:
                free, physical = capacity(directory)
                totals = dict(
                    c.execute(
                        select(Artifact.state, func.sum(Artifact.byte_size))
                        .where(Artifact.state != "released")
                        .group_by(Artifact.state)
                    ).all()
                )
                print(
                    "physical_free",
                    free,
                    physical,
                    "managed",
                    level(sum(totals.values()), PROFILE_LIMIT),
                    totals,
                )
    except AdmissionError as exc:
        parser.exit(1, str(exc) + "\n")
    except UnsafeStorage, OSError, SQLAlchemyError:
        parser.exit(1, "artifact_storage_unavailable: inspect and reconcile before retry\n")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()

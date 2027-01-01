"""Independent native checksum worker. PostgreSQL owns all scheduling decisions."""

import logging
import signal
from concurrent.futures import ThreadPoolExecutor, wait
from dataclasses import dataclass, field
from hashlib import sha256
from threading import Event
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from a2md.config import Settings
from a2md.database import database_engine

log = logging.getLogger("a2md.worker")


@dataclass(frozen=True)
class Claim:
    item: UUID
    principal: UUID
    generation: int
    ticket: UUID = field(repr=False)


def checksum(fixture):
    data = {"alpha": b"a2md:alpha", "beta": b"a2md:beta"}[fixture]
    return sha256(data).hexdigest()


class Queue:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.engine = database_engine(settings, "worker")

    def claim(self):
        with self.engine.begin() as c:
            row = c.execute(
                text("SELECT * FROM claim_checksum(:seconds)"),
                {"seconds": self.settings.lease_seconds},
            ).first()
        return Claim(*row) if row else None

    def advance(self, claim, action, digest=None):
        with self.engine.begin() as c:
            return c.scalar(
                text("SELECT advance_checksum(:id,:gen,:ticket,:action,:seconds,:digest)"),
                dict(
                    id=claim.item,
                    gen=claim.generation,
                    ticket=claim.ticket,
                    action=action,
                    seconds=self.settings.lease_seconds,
                    digest=digest,
                ),
            )

    def execute(self, claim, pool):
        fixture = self.advance(claim, "input")
        if fixture is None:
            return
        task = pool.submit(checksum, fixture)
        while not wait([task], timeout=self.settings.heartbeat_seconds).done:
            if not self.advance(claim, "renew"):
                return
        if task.exception() is not None:
            self.advance(claim, "failure")
        else:
            self.advance(claim, "success", task.result())


def run(settings, stop):
    queue = Queue(settings)
    try:
        with ThreadPoolExecutor(max_workers=1) as pool:
            while not stop.is_set():
                try:
                    claim = queue.claim()
                    if claim:
                        queue.execute(claim, pool)
                        continue
                except SQLAlchemyError:
                    log.warning("Database unavailable. Retrying after polling interval.")
                stop.wait(settings.poll_seconds)
    finally:
        queue.engine.dispose()


def main():
    stop = Event()
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, lambda *_: stop.set())
    run(Settings(), stop)


if __name__ == "__main__":
    main()

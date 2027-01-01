"""Opt-in native recovery qualification against an idle, dedicated test lane."""

import os
import select
import signal
import subprocess as sp
import sys
import time
from contextlib import contextmanager
from hashlib import sha256
from uuid import uuid4

import httpx
from sqlalchemy import text

from a2md.config import Settings
from a2md.database import database_engine
from a2md.invitations import provision
from a2md.worker import Claim, Queue

ORIGIN = "http://127.0.0.1:18081"
ENV = dict(
    os.environ,
    A2MD_PROFILE="test",
    A2MD_LEASE_SECONDS="3",
    A2MD_HEARTBEAT_SECONDS="0.5",
    A2MD_POLL_SECONDS="0.25",
)
COMMAND = [sys.executable, "-I", "-m"]
# Only the test subprocess installs these barriers. Production entry points take no hooks.
BARRIER = """
import sys,time
from a2md import worker
original=worker.Queue.advance
def advance(self,claim,action,digest=None):
    def hold():
        print("barrier",flush=True)
        time.sleep(45)
    if (action,sys.argv[1]) in (("input","claimed"),("success","computed")):
        hold()
    result=original(self,claim,action,digest)
    if action=="success" and sys.argv[1]=="committed":
        hold()
    return result
worker.Queue.advance=advance
if sys.argv[1]=="heartbeat":
    compute=worker.checksum
    def slow(name):
        time.sleep(4)
        return compute(name)
    worker.checksum=slow
worker.main()
"""


def listener():
    r = sp.run(["lsof", "-nP", "-t", "-iTCP:18081", "-sTCP:LISTEN"], text=True, capture_output=True)
    assert r.returncode in (0, 1) and not r.stderr
    return set(r.stdout.split())


@contextmanager
def child(module="a2md.worker", barrier=None):
    api = module == "a2md.api"
    if api:
        assert not listener()
    command = [sys.executable, "-I", "-c", BARRIER, barrier] if barrier else [*COMMAND, module]
    p = sp.Popen(command, env=ENV, stdout=sp.PIPE, stderr=sp.PIPE, text=True)
    try:
        if api:
            for _ in range(80):
                assert p.poll() is None
                if listener() == {str(p.pid)}:
                    break
                time.sleep(0.1)
            else:
                raise TimeoutError
        yield p
    finally:
        if p.poll() is None:
            p.send_signal(signal.SIGINT if api else signal.SIGTERM)
        try:
            _, logs = p.communicate(timeout=10)
        except sp.TimeoutExpired:
            p.kill()
            p.wait()
            raise
        assert "Traceback" not in logs
        if api:
            assert "Application shutdown complete" in logs and not listener()
        elif barrier in ("claimed", "computed", "committed"):
            assert p.returncode == -signal.SIGKILL
        else:
            assert p.returncode == 0


@contextmanager
def environment():
    cfg = Settings(profile="test")
    assert cfg.database == "a2md_test" and cfg.postgres_port == 55432 and cfg.http_port == 18081
    engine = database_engine(cfg, "migration")
    try:
        with engine.begin() as c:
            assert c.exec_driver_sql("SELECT current_database(),current_user").one() == (
                "a2md_test",
                "a2md_test_migration",
            )
            assert c.scalar(text("SELECT count(*) FROM work_items WHERE NOT done")) == 0
            code = provision(c, "issue", uuid4().hex)
        with httpx.Client(
            base_url=ORIGIN + "/api/v1/", headers={"Origin": ORIGIN}, timeout=8, trust_env=False
        ) as client:
            yield client, engine, code
    finally:
        engine.dispose()


def login(c, code):
    r = c.post("auth/invitation", json={"invitation_code": code})
    assert r.status_code == 200
    c.headers["X-CSRF-Token"] = r.headers["X-CSRF-Token"]
    assert c.post("workspace/initialize").status_code == 201


def submit(c, key, expected=202):
    r = c.post("test-operations", json={"fixture": "beta"}, headers={"Idempotency-Key": key})
    assert r.status_code == expected
    if expected == 503:
        assert r.json()["code"] == "service_unavailable"
        return None
    return r.json()["operation_id"]


def observe(c, uid, state):
    for _ in range(100):
        response = c.get("operations/" + uid)
        assert response.status_code == 200
        data = response.json()
        assert data["operation_id"] == uid
        if data["state"] == state:
            if state == "succeeded":
                assert data["result"] == sha256(b"a2md:beta").hexdigest()
            return data
        time.sleep(0.1)
    raise TimeoutError


def item(engine, uid):
    with engine.connect() as c:
        return c.execute(
            text("""
          SELECT id,owner_id,generation,claim_id,lease_until,done
          FROM work_items WHERE operation_id=:uid
        """),
            {"uid": uid},
        ).one()


def exercise(c, engine):
    q = Queue(Settings(profile="test"))
    try:
        for point in ("claimed", "computed", "committed"):
            uid = submit(c, uuid4().hex)
            with child(barrier=point) as process:
                assert select.select([process.stdout], [], [], 10)[0]
                assert process.stdout.readline().strip() == "barrier"
                old = item(engine, uid)
                assert old.generation == 1
                observe(c, uid, "succeeded" if point == "committed" else "running")
                process.kill()
                process.wait(timeout=5)
            with child() as successor:
                result = observe(c, uid, "succeeded")
                time.sleep(0.6)
                assert successor.poll() is None
            current = item(engine, uid)
            assert current.done and current.id == old.id
            assert current.generation == (1 if point == "committed" else 2)
            if point != "committed":
                stale = Claim(*old[:4])
                for action in ["renew", "success", "failure"]:
                    assert q.advance(stale, action, "0" * 64) is None
                assert observe(c, uid, "succeeded") == result
            print(point, "SIGKILL, final generation", current.generation, flush=True)
        uid = submit(c, uuid4().hex)
        with child(barrier="heartbeat"):
            observe(c, uid, "running")
            first = item(engine, uid)
            time.sleep(1.5)
            assert item(engine, uid).lease_until > first.lease_until
            observe(c, uid, "succeeded")
            assert item(engine, uid).generation == 1
        print("Heartbeat extended a three-second lease through four seconds of work")
    finally:
        q.engine.dispose()


def main():
    with environment() as (c, engine, code):
        key = uuid4().hex
        with child("a2md.api"):
            login(c, code)
            uid = submit(c, key)
            observe(c, uid, "queued")
        with child("a2md.api"):
            assert submit(c, key, 200) == uid
            observe(c, uid, "queued")
            with child():
                observe(c, uid, "succeeded")
            print("Queued across API restart, replay 200, native worker succeeded", flush=True)
            exercise(c, engine)
            assert c.post("auth/logout").status_code == 204


if __name__ == "__main__":
    main()

"""Opt-in CDP test driver. Requires an idle dedicated test API port and cluster."""

import json
import os
import runpy
import subprocess as sp
import sys
import tempfile
from contextlib import ExitStack
from pathlib import Path
from uuid import uuid4

from sqlalchemy import text, update

from a2md.config import Settings
from a2md.database import database_engine
from a2md.invitations import provision
from a2md.workspaces import Owner

native = runpy.run_path("integration/native_worker.py")
pg = runpy.run_path("scripts/local_pg.py")
ctl = [pg["BIN"] / "pg_ctl", "-D", pg["DATA"], "-w", "-t", "15"]


def cluster():
    with pg["admin"]("a2md_test") as c:
        sid = str(c.execute("select system_identifier from pg_control_system()").fetchone()[0])
        assert sid in sp.check_output([pg["BIN"] / "pg_controldata", pg["DATA"]], text=True)
        assert c.execute("show port").fetchone()[0] == "55432"
        pid = (pg["DATA"] / "postmaster.pid").read_text().splitlines()[0]
        assert sp.check_output(
            ["lsof", "-nP", "-t", "-iTCP:55432", "-sTCP:LISTEN"], text=True
        ).split() == [pid]
        return sid


def exercise(browser, output, engine, independent=False):
    tag = uuid4().hex[:8]
    with engine.begin() as c:

        def issue(label):
            code = provision(c, "issue", label)
            display = label.split("-")[0].title()
            c.execute(
                update(Owner).where(Owner.subject == "local:" + label).values(display_name=display)
            )
            return dict(label=display, subject=label, code=code)

        b = issue("river-" + tag)
        a = issue("orchard-" + tag) if not independent else None

    def workspace():
        with engine.connect() as c:
            return c.scalar(
                text(
                    "SELECT w.id FROM workspaces w JOIN owners o ON o.id=w.owner_id "
                    "WHERE o.subject=:subject"
                ),
                {"subject": "local:" + a["subject"]},
            )

    sid = cluster()
    stopped = False

    def resume():
        nonlocal stopped
        sp.run([*ctl, "-l", pg["ROOT"] / "postgres.log", "start"], check=True)
        stopped = False
        assert cluster() == sid

    api = ExitStack()
    api.enter_context(native["child"]("a2md.api"))
    try:
        with sp.Popen(
            ["node", "../tests/browser.cjs", "authenticated"],
            stdin=sp.PIPE,
            stdout=sp.PIPE,
            text=True,
            env=dict(
                os.environ,
                A2MD_ORIGIN=native["ORIGIN"],
                A2MD_BROWSER=browser,
                A2MD_OUTPUT=str(output),
            ),
        ) as p:
            for line in p.stdout:
                if not line.startswith("STEP "):
                    print(line.strip(), flush=True)
                    continue
                step = line.split()[1]
                print("Browser step", step, flush=True)
                response = True
                if step == "begin":
                    response = dict(
                        a={k: a[k] for k in ("label", "code")} if a else None,
                        b={k: b[k] for k in ("label", "code")},
                        chrome=browser == "chrome",
                        independent=independent,
                    )
                elif step == "remember":
                    original = workspace()
                    assert original
                elif step == "restart":
                    api.close()
                    api.enter_context(native["child"]("a2md.api"))
                elif step == "verify":
                    assert workspace() == original
                elif step == "stop-db":
                    assert browser == "chrome" and cluster() == sid
                    sp.run([*ctl, "-m", "fast", "stop"], check=True)
                    stopped = True
                elif step == "start-db":
                    assert stopped
                    resume()
                elif step == "revoke":
                    with engine.begin() as c:
                        provision(c, "revoke", b["subject"])
                else:
                    raise RuntimeError("Unexpected test step")
                p.stdin.write(json.dumps(response) + "\n")
                p.stdin.flush()
            assert p.wait(timeout=10) == 0
    finally:
        try:
            if stopped:
                resume()
        finally:
            api.close()


def main():
    cfg = Settings(profile="test")
    assert cfg.postgres_port == 55432 and cfg.http_port == 18081 and cfg.database == "a2md_test"
    assert not native["listener"]()
    output = Path(tempfile.mkdtemp(prefix="a2md-m07-", dir="/private/tmp"))
    print(output, flush=True)
    engine = database_engine(cfg, "migration")
    try:
        for browser in sys.argv[1:] or ["chrome", "edge"]:
            assert browser in ("chrome", "edge")
            exercise(browser, output, engine)
            exercise(browser, output, engine, True)
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()

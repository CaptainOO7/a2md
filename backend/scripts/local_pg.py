"""One-time initialization of a private local cluster and its two databases."""

import os
import secrets
import shutil
import subprocess
import sys
from pathlib import Path

import psycopg
from psycopg import sql

ROOT = Path(__file__).resolve().parents[1] / ".local"
DATA = ROOT / "data"
SOCKET = ROOT / "socket"
BIN = ROOT / "pg17" / "bin"
ADMIN = "a2md_bootstrap"


def write_new(name, value):
    with (ROOT / name).open("x") as f:
        f.write(value + "\n")


def init():
    if DATA.exists() or SOCKET.exists() or (ROOT / "admin").exists():
        raise SystemExit("Refusing to replace a local cluster")
    SOCKET.mkdir(mode=0o700)
    write_new("admin", secrets.token_hex(32))
    cluster = "a2md_" + secrets.token_hex(12)
    write_new("cluster", cluster)
    subprocess.run(
        [
            BIN / "initdb",
            "-D",
            DATA,
            "-U",
            ADMIN,
            "--pwfile",
            ROOT / "admin",
            "--auth=scram-sha-256",
            "--locale=C",
            "--encoding=UTF8",
            "--data-checksums",
        ],
        check=True,
    )
    with (DATA / "postgresql.conf").open("a") as f:
        socket_dir = str(SOCKET).replace("'", "''")
        f.write(f"""
cluster_name = '{cluster}'
listen_addresses = '127.0.0.1'
port = 55432
unix_socket_directories = '{socket_dir}'
unix_socket_permissions = 0700
password_encryption = 'scram-sha-256'
log_min_error_statement = panic
shared_buffers = '32MB'
max_connections = 32
""")
    # Only the bootstrap role uses the local socket. No TCP admin access.
    (DATA / "pg_hba.conf").write_text(
        f"local all {ADMIN} scram-sha-256\n"
        "host a2md_dev,a2md_test a2md_dev_runtime,a2md_test_runtime,"
        "a2md_dev_migration,a2md_test_migration 127.0.0.1/32 scram-sha-256\n"
    )


def admin(database):
    conn = psycopg.connect(
        host=str(SOCKET),
        port=55432,
        user=ADMIN,
        dbname=database,
        password=(ROOT / "admin").read_text().strip(),
        connect_timeout=3,
        autocommit=True,
    )
    row = conn.execute(
        "SELECT current_database(), current_setting('cluster_name'), "
        "current_setting('data_directory'), current_user"
    ).fetchone()
    if row != (database, (ROOT / "cluster").read_text().strip(), str(DATA), ADMIN):
        conn.close()
        raise SystemExit("Unexpected cluster or database")
    return conn


def prepare():
    with admin("postgres") as conn:
        for suffix in ("dev", "test"):
            database = f"a2md_{suffix}"
            db = sql.Identifier(database)
            for purpose in ("migration", "runtime"):
                role = f"{database}_{purpose}"
                password = secrets.token_hex(32)
                write_new(role, password)
                verifier = conn.pgconn.encrypt_password(password.encode(), role.encode()).decode()
                conn.execute(
                    sql.SQL(
                        "CREATE ROLE {} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE "
                        "NOBYPASSRLS PASSWORD {}"
                    ).format(sql.Identifier(role), sql.Literal(verifier))
                )
            migration = sql.Identifier(database + "_migration")
            runtime = sql.Identifier(database + "_runtime")
            conn.execute(sql.SQL("CREATE DATABASE {} TEMPLATE template0").format(db))
            conn.execute(sql.SQL("REVOKE ALL ON DATABASE {} FROM PUBLIC").format(db))
            conn.execute(
                sql.SQL("GRANT CONNECT ON DATABASE {} TO {}, {}").format(db, migration, runtime)
            )
            with admin(database) as target:
                target.execute("REVOKE ALL ON SCHEMA public FROM PUBLIC")
                target.execute(
                    sql.SQL("GRANT USAGE, CREATE ON SCHEMA public TO {}").format(migration)
                )
                target.execute(sql.SQL("GRANT USAGE ON SCHEMA public TO {}").format(runtime))


def prepare_login(purpose):
    """One-time addition for new and existing local clusters."""
    hba = DATA / "pg_hba.conf"
    with admin("postgres") as conn:
        if any((ROOT / f"a2md_{env}_{purpose}").exists() for env in ("dev", "test")):
            raise SystemExit("Role credentials already exist")
        with (ROOT / f"pg_hba.before-{purpose}").open("xb") as backup, hba.open("rb") as src:
            shutil.copyfileobj(src, backup)
        rules = []
        for db in ("a2md_dev", "a2md_test"):
            role = db + "_" + purpose
            password = secrets.token_hex(32)
            write_new(role, password)
            verifier = conn.pgconn.encrypt_password(password.encode(), role.encode()).decode()
            login = sql.Identifier(role)
            conn.execute(
                sql.SQL(
                    "CREATE ROLE {} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE "
                    "NOBYPASSRLS PASSWORD {}"
                ).format(login, sql.Literal(verifier))
            )
            conn.execute(
                sql.SQL("GRANT CONNECT ON DATABASE {} TO {}").format(sql.Identifier(db), login)
            )
            with admin(db) as target:
                target.execute(sql.SQL("GRANT USAGE ON SCHEMA public TO {}").format(login))
            rules.append(f"host {db} {role} 127.0.0.1/32 scram-sha-256\n")
        with hba.open("a") as output:
            output.writelines(rules)
        if conn.execute(
            "SELECT count(*) FROM pg_hba_file_rules WHERE error IS NOT NULL"
        ).fetchone()[0]:
            raise SystemExit("Invalid private cluster authentication configuration")
        conn.execute("SELECT pg_reload_conf()")


if __name__ == "__main__":
    os.umask(0o077)
    if ROOT.is_symlink() or ROOT.stat().st_mode & 0o077:
        raise SystemExit("A private .local directory is required")
    if sys.argv[1:] == ["init"]:
        init()
    elif sys.argv[1:] == ["prepare"]:
        prepare()
    elif sys.argv[1:] in (["identity"], ["worker"]):
        prepare_login(sys.argv[1])
    else:
        raise SystemExit("Choose init, prepare, identity or worker")

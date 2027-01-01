# a2md backend development

M0.5 adds private immutable synthetic artifacts to authenticated workspaces.
The API can start and answer liveness without a database or credentials.
Only development and test profiles are supported. There is no enterprise login.

## Install from the lock

Run the commands below from `backend/` on macOS ARM64 with uv 0.12.5 on
PATH and native CPython 3.14.7 at the path shown. The first sync needs
PyPI access. It creates `.venv`, installs the local package in editable
mode and includes the development group. No activation is needed.

```sh
uv --no-config --no-cache --no-python-downloads sync --frozen --python "$HOME/.local/bin/python3.14"
```

`.python-version` records the qualified patch. The project targets the
3.14 series from that patch onward. Review a runtime change before changing
the pin. Dependency ranges constrain supported API families. The lock
selects exact distributions, including Psycopg's binary implementation
for local development. HTTPX is a development dependency for API tests.

## Verify locally

These checks use the installed environment and need no registry access.

```sh
uv --no-config --no-cache --no-python-downloads lock --check --offline
uv --no-config --no-cache --no-python-downloads sync --frozen --offline --check
uv --no-config --no-cache pip check --offline
.venv/bin/python -I -c 'import a2md, platform, sys; print(a2md.__file__, platform.python_version(), platform.machine(), sys.prefix != sys.base_prefix)'
.venv/bin/python -I -m pytest -q
.venv/bin/ruff check src tests integration migrations scripts
.venv/bin/ruff format --check src tests integration migrations scripts
```

The import check should identify the local source package, 3.14.7, arm64
and an isolated interpreter (`True`). Tests cover package and dependency
imports, settings validation and a cold import with service calls guarded.

## Local settings

See [.env.example](.env.example). `Settings()` reads prefixed environment
variables and defaults. To use a private override file, copy the example
to the ignored `.env` and explicitly call `Settings(_env_file=".env")`
from this directory. Environment variables override file values. No file
is read automatically on import.

Use `A2MD_PROFILE=development` for port 18080 or `A2MD_PROFILE=test` for
regression port 18081. Both profiles use IPv4 loopback only. All three
configured ports must be distinct. The PostgreSQL port defaults
to 55432 and excludes 5432. Settings do not bind ports or connect to
PostgreSQL. Managed storage requires explicit initialization below.

Keep machine-specific files in ignored `.env` variants or `.local/`.
Keep real credentials out of fixtures and the tracked example. Worker startup is deferred.

## Start and stop the local API

From `backend/`, check that the selected loopback port is free. Leave
existing listeners alone. The native launcher uses Uvicorn and disables
access logs and proxy headers. Its default profile uses 127.0.0.1:18080.

```sh
.venv/bin/python -I -m a2md.api
```

Set `A2MD_PROFILE=test` in the process environment to select the regression
port instead. The launcher reads environment variables, without loading
dotenv files. Tests can call `a2md.api.create_app(settings)` directly.
FastAPI's standard lifespan handles startup and shutdown. Workspace and identity pools open lazily and close on shutdown. Press Ctrl-C in the server terminal and
wait for shutdown to complete.

While the default server runs, check it in another terminal:

```sh
curl --noproxy '*' -i http://127.0.0.1:18080/api/v1/health/live
```

Expect HTTP 200, JSON `{"status":"ok"}` and a fresh `X-Request-ID`.
This proves the process answers HTTP. It says nothing about database,
worker or provider readiness. HEAD returns headers without a body.

Check database readiness separately:

```sh
curl --noproxy '*' -i http://127.0.0.1:18080/api/v1/health/ready
```

HTTP 200 with `{"status":"ready"}` verifies the selected runtime connection,
revision 0003, active workspace and artifact RLS, artifact read access,
workspace read and insert grants,
identity lookup, session insert and revocation privileges. HTTP 503 reports a
safe problem if unavailable. The check neither migrates nor writes data.
It does not test workers, external services or every schema constraint.

## HTTP contract

Use the same origin and the `/api/v1` prefix. Each request receives a
server-generated opaque ID, regardless of any incoming ID. Use it only
for correlation. Failure logs contain the ID and status without paths,
query values, bodies, cookies, authorization headers or exception text.

Errors use `application/problem+json` with `type`, `title`, `status`,
`detail`, `code` and `request_id`. The status and request ID match the
HTTP status and response header. Use the code for program logic.

| Status | Code | Meaning |
|---|---|---|
| 401 | `unauthorized` | Missing, malformed, disabled, revoked or expired credentials or session |
| 403 | `forbidden` | Origin, host, profile or CSRF check failed |
| 429 | `rate_limited` | Retry after the indicated number of seconds |
| 404 | `not_found` | Unknown route or missing resource |
| 405 | `method_not_allowed` | Check the Allow header |
| 416 | `range_not_satisfiable` | No satisfiable bytes in a single range |
| 422 | `validation_error` | Invalid request data |
| 500 | `internal_error` | Unexpected failure before response headers |
| 503 | `service_unavailable` | Dependency unavailable or artifact failed verification |

[openapi.json](openapi.json) records health, authentication, workspace and artifact operations. No
interactive documentation or diagnostic routes are served. Liveness takes
no request parameters, so it has no generated 422 response. The tests
exercise validation and exceptions on isolated fixture routes. When adding
validated operations, explicitly document the problem response in place
of FastAPI's default validation schema.

Regenerate the contract after an intentional API change and review its diff:

```sh
.venv/bin/python -I -m a2md.export_openapi > openapi.json
```

The full pytest command above includes ASGI and schema drift checks.
Run only the API tests with:

```sh
.venv/bin/python -I -m pytest -q tests/test_api.py
```

## Independent PostgreSQL 17.12 on the development Mac

Run from `backend/`. All paths below are private, ignored and specific to
this checkout. Never point these commands at a shared installation or
cluster. Keep the checkout in place while the cluster is running. There
is no automatic startup. For an existing setup, skip installation,
initialization and preparation.

### One-time installation

The qualified ARM64 build uses Apple Command Line Tools, make, Bison,
Flex and system zlib. It uses C locale, UTF-8 and no ICU or readline.
Start with a new private directory. Verify the official distribution
before extracting it. The qualified source SHA-256 is
`9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55`.

```sh
(
  set -e
  umask 077
  mkdir -m 700 .local .local/build
  prefix="$PWD/.local/pg17"
  cd .local/build
  for f in postgresql-17.12.tar.bz2.sha256 postgresql-17.12.tar.bz2; do
    curl -fsS --max-time 120 --retry 2 "https://ftp.postgresql.org/pub/source/v17.12/$f" -o "$f"
  done
  shasum -a 256 -c postgresql-17.12.tar.bz2.sha256
  tar -xjf postgresql-17.12.tar.bz2
  cd postgresql-17.12
  export PATH=/usr/bin:/bin:/usr/sbin:/sbin
  ./configure --prefix="$prefix" --without-icu --without-readline
  make -j6
  make install
)
```

### Initialize, start and prepare

Before starting, verify that nothing is listening on 55432. If occupied,
stop here and leave the listener alone. On a fresh installation initialize
exactly once:

```sh
.venv/bin/python -I scripts/local_pg.py init
```

For each controlled start use:

```sh
.local/pg17/bin/pg_ctl -D "$PWD/.local/data" -l "$PWD/.local/postgres.log" -w -t 15 start
```

Prepare the new databases and roles once, after startup:

```sh
.venv/bin/python -I scripts/local_pg.py prepare
```

On a fresh cluster or when upgrading from 0001, run this once after
preparation and before migration. It backs up the dedicated cluster's
HBA file, creates two identity logins and reloads that cluster's rules.

```sh
.venv/bin/python -I scripts/local_pg.py identity
```

Bootstrap steps refuse to overwrite existing credentials. If interrupted,
inspect the private state before recovery. Do not reinitialize an existing
cluster. The bootstrap administrator uses only the private Unix socket.
SCRAM-SHA-256 is required on the socket and IPv4 loopback. Data checksums
are enabled. The database cluster has its own random name in `.local/cluster`.
Each connection checks it, the database name and the login before use.

The two profiles use `a2md_dev` and `a2md_test`. Each has independent
`<database>_migration`, `<database>_identity` and `<database>_runtime` login files under
`A2MD_CREDENTIAL_DIR` (default `.local`). Keep the directory at 0700 and
files at 0600. Passwords are read only for the selected role and never
placed in the engine URL. Local processes running under the same macOS
account share filesystem trust. These files are for local development only.

### Migrate and verify

From the project environment use the profile explicitly. Alembic opens
a separate migration connection. Ordinary API startup never creates tables.

```sh
A2MD_PROFILE=test .venv/bin/alembic upgrade head
A2MD_PROFILE=test .venv/bin/alembic current
A2MD_PROFILE=test .venv/bin/alembic check
A2MD_PROFILE=development .venv/bin/alembic upgrade head
A2MD_PROFILE=development .venv/bin/alembic current
A2MD_PROFILE=development .venv/bin/alembic check
```

Revisions 0002 and 0003 are forward-only. Existing owners start disabled and retain
their workspaces. Revision 0001 permits downgrade only in an empty dedicated test database.
The qualification cycle used `A2MD_PROFILE=test .venv/bin/alembic downgrade base`
after checking the private data directory, database, empty tables and the
server system identifier against `pg_controldata`, then upgraded again.
Never downgrade development or a populated test database.

Run the separate integration suite only with both databases migrated and
both artifact roots initialized as described below.

```sh
.venv/bin/python -I -m pytest -q integration --tb=no
.venv/bin/python -I -m pytest -q integration/test_identity.py --tb=no
```

It checks both login boundaries and inserts small synthetic fixtures in
the test database only. Each run uses fresh subjects and leaves its committed
rows in place. The normal pytest command stays offline. To check recovery,
keep the test API running with `A2MD_PROFILE=test`, compare a committed
workspace through fresh application processes and verify live/ready on
port 18081 before, during and after a controlled database restart. Check
the dedicated cluster identity and listener PID before stopping it.

Controlled shutdown of this cluster only:

```sh
.local/pg17/bin/pg_ctl -D "$PWD/.local/data" -m fast -w -t 15 stop
```

### Persistence and authorization boundaries

The bootstrap administrator owns the databases. Migration roles create
tables in their own public schema. Runtime roles have no schema creation,
temporary table, migration or owner-table privileges. They can read the
revision, read their workspace and insert only its owner ID. PostgreSQL
generates UUIDs and timestamps. A unique subject identifies a synthetic
principal. A unique foreign key enforces one workspace per owner.

Use one short READ COMMITTED session per unit of work. Successful exit
commits and exceptions roll back. Never wait for external services inside
a transaction. The runtime pool defaults to four connections with no
overflow. Checkout, connection and SQL statement timeouts each default to
three seconds. Migration connections use no pool.

Only trusted internal callers supply an owner UUID. The repository filters
reads and fixes the owner on insert. A transaction-local setting selects
the workspace RLS scope. Missing or malformed context grants no rows.
UPDATE and DELETE are denied by both privileges and policies. The migration
table owner is privileged and is used for fixture setup only in tests.
RLS protects against missed predicates. A principal with arbitrary SQL
access to a runtime login can set custom PostgreSQL settings, so the
application must protect those logins and authenticate owner context.
No browser input establishes that context. Future private tables require
their own policies and tests.

## Local invitations and private workspaces

Use only synthetic labels. From `backend/` after upgrading, issue one
credential per new owner. The restricted CLI uses migration authority.
The API has no provisioning route.

```sh
A2MD_PROFILE=development .venv/bin/python -I -m a2md.invitations issue orchard
A2MD_PROFILE=development .venv/bin/python -I -m a2md.invitations issue river
```

The CLI reports an exclusive 0600 file under the ignored 0700 credential
directory. Never paste secrets into argv, logs, screenshots or browser
storage. Use the latest issued file for the exact label. Old files remain
private and become unusable after rotation. Lifecycle examples, to run
only when intentionally changing the named owner's access, follow.

```sh
A2MD_PROFILE=development .venv/bin/python -I -m a2md.invitations rotate orchard
A2MD_PROFILE=development .venv/bin/python -I -m a2md.invitations revoke orchard
A2MD_PROFILE=development .venv/bin/python -I -m a2md.invitations disable orchard
```

A unique `local:` subject maps to one owner UUID. Rotation serializes on
that owner and replaces the credential without transferring ownership.
Invitations are reusable for 30 days. Revocation permits later reissue.
Disablement blocks reissue. Sessions expire absolutely after eight hours
by default (`A2MD_SESSION_HOURS`, 1–24). On every protected request the
database checks both expirations, both revocations and the enabled flag.
A new login revokes the presented session and issues a fresh one.

Both token types combine a UUID selector with 256 random secret bits.
PostgreSQL stores the selector and SHA-256 of the ASCII string
`a2md:<kind>:<full token>` with separate invitation and session domains.
These are machine-generated high-entropy credentials. Verification uses
`compare_digest`, including a dummy comparison for a missing selector.
The CSRF proof is HMAC-SHA256 over `a2md:csrf:v1` keyed by the session
token. Keep the returned proof in memory and recover it from GET /me.

| Login | Scope in its own database |
|---|---|
| Bootstrap | Private socket administration and provisioning of database roles |
| Migration | Table ownership, migrations and restricted synthetic identity administration |
| Identity | Read owner ID, display name and enabled flag, read invitations, read and insert sessions, update only session revocation time |
| Runtime | Read revision, read and initialize workspaces and read artifacts under owner RLS |

Identity has cross-owner lookup authority and no workspace access.
Table and column grants protect identity records from runtime and PUBLIC.
The API passes only the session-derived UUID to the workspace transaction.
Each connection pool has the configured bound independently.

### Exercise the local API

With the development launcher running, use an in-memory HTTPX cookie jar.
Use separate browser profiles or clients for development and test because
cookies are shared across ports on the same host. This example prints only
status codes. It initializes a real synthetic workspace on first use.

```sh
.venv/bin/python -I - <<'PY'
from pathlib import Path
import httpx

origin = "http://127.0.0.1:18080"
files = Path(".local").glob("development-orchard-" + "?" * 32 + ".invite")
invite = max(files, key=lambda p: p.stat().st_mtime_ns)
with httpx.Client(base_url=origin + "/api/v1/", headers={"Origin": origin}, trust_env=False) as client:
    login = client.post("auth/invitation", json={"invitation_code": invite.read_text().strip()})
    print(login.raise_for_status().status_code)
    me = client.get("me").raise_for_status()
    client.headers["X-CSRF-Token"] = me.headers["X-CSRF-Token"]
    print(me.status_code)
    print(client.post("workspace/initialize").raise_for_status().status_code)
    print(client.get("workspace").raise_for_status().status_code)
    print(client.post("auth/logout").raise_for_status().status_code)
PY
```

Private routes require the exact configured Host. POST requires a matching
Origin including scheme and port. Authenticated POST also requires the
session proof. No query fields are accepted. The host-only `a2md_session`
cookie uses HttpOnly, SameSite=Strict and Path=/api/v1. Secure is required
on HTTPS. Plain HTTP is allowed only on controlled IPv4 loopback.
All responses use no-store. No cross-origin access is enabled.

Login and GET /me return owner_id and display_name without creating data
in the workspace. GET /workspace returns 404 until initialized. Empty-body
POST /workspace/initialize returns workspace_id and owner_id with 201 on
creation or 200 for the same workspace. Empty-body logout returns 204 and
clears the cookie. Replay returns 401 and leaves the workspace intact.

The process-local rolling window admits 20 validated login attempts per
minute by default (`A2MD_LOGIN_LIMIT`, 1–100), including successes across
all users. Each attempt ages out after 60 seconds. Restart resets the
window. This shared limit can temporarily block other local users and
does not coordinate across instances.

## Managed synthetic artifacts (M0.5)

Use the dedicated PostgreSQL installation above and migrate both profiles
to 0003. Database readiness checks schema and privileges. Actual metadata
and download requests verify storage separately. Artifact registration
and recovery are restricted local administration commands using migration
authority. The API runtime has SELECT under artifact RLS. The identity
login has no artifact grants. No public import or upload route exists.

### One-time setup

From `backend/`, keep the default ignored credential directory on the
qualified local Mac volume. Each profile has a separate 0700 directory.
The private marker binds the cluster name, profile and directory inode.
Initialize once per empty profile. Never replace a missing populated root.

```sh
A2MD_PROFILE=test .venv/bin/python -I -m a2md.fixtures init
A2MD_PROFILE=development .venv/bin/python -I -m a2md.fixtures init
```

Use the invitation flow above for both labels, including workspace
initialization. Each registration prints a new artifact UUID and stores
an independent 65,536-byte synthetic object. Keep the returned UUID for
the retrieval example. No paths, URLs or caller-supplied bytes are accepted.

```sh
A2MD_PROFILE=development .venv/bin/python -I -m a2md.fixtures status
A2MD_PROFILE=development .venv/bin/python -I -m a2md.fixtures register orchard
A2MD_PROFILE=development .venv/bin/python -I -m a2md.fixtures register river
```

The synthetic budget is split into two fixed 32 MiB partitions to bound
combined use at 64 MiB without cross-database access. Each owner has
16 MiB and each fixture at most 1 MiB. The 75% warning and 90% critical
levels apply independently to the filesystem and each managed partition.
At critical managed usage new reservations stop. Physical utilization
is critical on the qualification host. Only this synthetic mechanism
can admit at critical physical utilization, subject to 10 GiB remaining
after pending bytes and the new allocation. Ordinary admission is disabled.
The admission snapshot records free bytes and both levels. External disk
consumption can change after the check.

### Authorized reads

Start the native development API as above. To retrieve an orchard object,
set ARTIFACT_ID in the shell to its returned UUID. This client prints status codes and
verifies bytes in memory. No raw credentials or content are printed.

```sh
.venv/bin/python -I - <<'PY'
from pathlib import Path
from uuid import UUID
import os
import hashlib
import httpx

uid = UUID(os.environ["ARTIFACT_ID"])
origin = "http://127.0.0.1:18080"
files = Path(".local").glob("development-orchard-" + "?" * 32 + ".invite")
invite = max(files, key=lambda p: p.stat().st_mtime_ns)
with httpx.Client(base_url=origin + "/api/v1/", headers={"Origin": origin}, trust_env=False) as c:
    auth = c.post("auth/invitation", json={"invitation_code": invite.read_text().strip()})
    auth.raise_for_status()
    try:
        path = f"artifacts/{uid}"
        meta = c.get(path).raise_for_status()
        full = c.get(path + "/content").raise_for_status()
        part = c.get(path + "/content", headers={"Range": "bytes=0-7"}).raise_for_status()
        head = c.head(path + "/content").raise_for_status()
        assert hashlib.sha256(full.content).hexdigest() == meta.json()["sha256"]
        assert part.status_code == 206 and part.content == full.content[:8]
        assert not head.content
        print(meta.status_code, full.status_code, part.status_code, head.status_code)
    finally:
        c.post("auth/logout", headers={"X-CSRF-Token": auth.headers["X-CSRF-Token"]}).raise_for_status()
PY
```

The current session supplies the owner. Foreign and absent UUIDs give 404
before any file or Range check. Metadata includes the ID, size, SHA-256,
media type, UTC creation time and available state. The API verifies the
complete bounded object before serving even a range. Content streams from
the same open handle in at most 16 KiB chunks as a no-store, nosniff
binary attachment. HEAD ignores Range and returns full headers only.
GET accepts one bounded, open-ended or suffix byte range (206). A single
unsatisfiable interval returns 416 with the authorized size. Malformed,
unknown-unit or multiple ranges are ignored (200). A missing or invalid
accepted object fails closed with 503.

### Publication and recovery

A private directory lock serializes registrations and reconciliation.
A short PostgreSQL table lock protects aggregate quota checks and the
committed reserved intent. A workspace owner foreign key fixes ownership.
Generated UUID keys are checked before descriptor-relative access. Staging
uses exclusive creation and records the inode before writing. Read-only
0400 content is flushed with fsync and Darwin F_FULLFSYNC. Publication
verifies the size and digest and uses renameatx_np with RENAME_EXCL on the
same filesystem. Directory fsync and final verification precede the
available-state commit. Only that commit permits acknowledgment.

After interruption reconcile before retrying. A new registration always
creates a new ID. Use status to inspect aggregate byte counts by state.

```sh
A2MD_PROFILE=development .venv/bin/python -I -m a2md.fixtures recover
A2MD_PROFILE=test .venv/bin/python -I -m a2md.fixtures recover
A2MD_PROFILE=test .venv/bin/python -I -m a2md.fixtures status
.venv/bin/python -I -m pytest -q integration/test_artifacts.py --tb=no
```

An empty intent or safely identified partial stage becomes released.
Verified staging completes publication. A verified published inode with
a pending intent completes acceptance. An ambiguous collision stays
blocked for inspection. Invalid accepted bytes become unavailable and
retain their charge. Recovery never deletes accepted files or sweeps
unknown paths. Only released intents stop counting against quota.

Integration tests deliberately leave bounded synthetic rows, including
blocked and invalid cases. Monitor capacity before repeating them. Stop
at the limit for owner review. Tests exercise registration process kills,
I/O errors, transaction failure and restart recovery. Power interruption,
independent backup restoration, other filesystems and production storage
remain unqualified. Local processes under the same OS account share trust.

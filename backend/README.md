# a2md backend development

M0.3 adds PostgreSQL-backed private workspaces and database readiness.
The API can start and answer liveness without a database or credentials.
There are no public workspace operations or authentication yet.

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
PostgreSQL. Artifact roots remain future work.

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
FastAPI's standard lifespan handles startup and shutdown. The first readiness check creates a lazy runtime pool. Shutdown disposes it. Press Ctrl-C in the server terminal and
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
revision 0001, owner table presence, workspace columns, active RLS and
the required workspace read and insert privileges. HTTP 503 reports a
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
| 404 | `not_found` | Unknown route or missing resource |
| 405 | `method_not_allowed` | Check the Allow header |
| 422 | `validation_error` | Invalid request data |
| 500 | `internal_error` | Unexpected failure before response headers |
| 503 | `service_unavailable` | Database or initial schema unavailable |

[openapi.json](openapi.json) records GET and HEAD liveness and GET readiness. No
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

Both bootstrap steps refuse to overwrite existing credentials. If interrupted,
inspect the private state before recovery. Do not reinitialize an existing
cluster. The bootstrap administrator uses only the private Unix socket.
SCRAM-SHA-256 is required on the socket and IPv4 loopback. Data checksums
are enabled. The database cluster has its own random name in `.local/cluster`.
Each connection checks it, the database name and the login before use.

The two profiles use `a2md_dev` and `a2md_test`. Each has independent
`<database>_migration` and `<database>_runtime` login files under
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

Revision 0001 permits downgrade only in an empty dedicated test database.
The qualification cycle used `A2MD_PROFILE=test .venv/bin/alembic downgrade base`
after checking the private data directory, database, empty tables and the
server system identifier against `pg_controldata`, then upgraded again.
Never downgrade development or a populated test database.

Run the separate integration suite only with both databases migrated:

```sh
.venv/bin/python -I -m pytest -q integration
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

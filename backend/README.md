# a2md backend development

M0.2 adds a local FastAPI process with one liveness operation. It needs
no database, worker, credentials, artifact storage or external services.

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
.venv/bin/ruff check src tests
.venv/bin/ruff format --check src tests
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
configured ports must be distinct. The PostgreSQL placeholder defaults
to 55432 and excludes 5432. Settings do not bind ports or connect to
PostgreSQL. Separate databases, roles and artifact roots remain future work.

Keep machine-specific files in ignored `.env` variants or `.local/`.
Keep real credentials out of fixtures and the tracked example. Database provisioning,
migrations and worker startup are deferred.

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
FastAPI's standard lifespan handles startup and shutdown. There are no
external resources to initialize. Press Ctrl-C in the server terminal and
wait for shutdown to complete.

While the default server runs, check it in another terminal:

```sh
curl --noproxy '*' -i http://127.0.0.1:18080/api/v1/health/live
```

Expect HTTP 200, JSON `{"status":"ok"}` and a fresh `X-Request-ID`.
This proves the process answers HTTP. It says nothing about database,
worker or provider readiness. HEAD returns headers without a body.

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

[openapi.json](openapi.json) records the implemented GET operation. No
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

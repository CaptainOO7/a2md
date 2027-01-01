# a2md backend development

M0.1 provides an installable package, local settings and engineering checks.
There is no running API, database setup or worker yet. No service credentials
or external integrations are needed.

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
Keep real credentials out of fixtures and the tracked example. API startup,
database provisioning and migrations, and worker startup are deferred.

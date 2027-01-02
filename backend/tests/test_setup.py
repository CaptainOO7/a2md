import os
import platform
import subprocess
import sys
from importlib import import_module, metadata
from pathlib import Path

import pytest
from pydantic import ValidationError

import a2md
from a2md.config import Settings

ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture(autouse=True)
def clean_settings(monkeypatch):
    for key in os.environ.copy():
        if key.upper().startswith("A2MD_"):
            monkeypatch.delenv(key)


def test_installed_package_and_runtime():
    assert platform.python_implementation() == "CPython"
    assert platform.python_version() == (ROOT / ".python-version").read_text().strip()
    assert sys.prefix != sys.base_prefix
    assert metadata.version("a2md")
    assert Path(a2md.__file__).is_file()


@pytest.mark.parametrize(
    "name",
    [
        "fastapi",
        "uvicorn",
        "pydantic",
        "pydantic_settings",
        "sqlalchemy",
        "psycopg",
        "alembic",
        "httpx",
    ],
)
def test_dependency_import(name):
    import_module(name)


def test_settings_example_and_profiles(monkeypatch):
    defaults = Settings()
    assert Settings(_env_file=ROOT / ".env.example") == defaults
    assert defaults.http_host == defaults.postgres_host == "127.0.0.1"
    assert (defaults.http_port, defaults.postgres_port) == (18080, 55432)
    monkeypatch.setenv("A2MD_PROFILE", "test")
    assert Settings().http_port == 18081
    monkeypatch.setenv("A2MD_REGRESSION_PORT", "19081")
    assert Settings(_env_file=ROOT / ".env.example").http_port == 19081


@pytest.mark.parametrize(
    "overrides",
    [
        {"profile": "production"},
        {"http_host": "0.0.0.0"},
        {"postgres_host": "example.invalid"},
        {"postgres_port": 5432},
        {"development_port": 0},
        {"regression_port": 65536},
        {"development_port": 18081},
        {"postgres_port": 18080},
    ],
)
def test_invalid_settings(overrides):
    with pytest.raises(ValidationError):
        Settings(**overrides)


def test_cold_import_without_services():
    # Run outside the checkout without pytest's module cache or Python path adjustments.
    subprocess.run(
        [
            sys.executable,
            "-I",
            "-c",
            """
import sys
from unittest.mock import patch

def guard(event, args):
    if event in {"socket.connect", "socket.bind", "socket.getaddrinfo", "sqlite3.connect"}:
        raise AssertionError(event)

sys.addaudithook(guard)
with patch("psycopg.connect") as connect, patch("sqlalchemy.create_engine") as engine:
    from a2md.config import Settings
    Settings()
    connect.assert_not_called()
    engine.assert_not_called()
""",
        ],
        cwd=sys.prefix,
        check=True,
        timeout=20,
    )

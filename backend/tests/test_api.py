import asyncio
import json
import re
import subprocess
import sys
from pathlib import Path

import pytest
from fastapi import Body, HTTPException, Request
from httpx import ASGITransport, AsyncClient

from a2md.api import create_app
from a2md.config import Settings
from a2md.export_openapi import export

READY = "/api/v1/health/ready"
LIVE = "/api/v1/health/live"
CONTRACT = Path(__file__).resolve().parents[1] / "openapi.json"
CANARY = "synthetic-private-value"
pytestmark = pytest.mark.anyio


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
def app():
    return create_app(Settings(profile="test"))


def client(app):
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test.invalid")


def correlation(response):
    value = response.headers["X-Request-ID"]
    assert re.fullmatch("[0-9a-f]{32}", value)
    return value


def assert_problem(response, status, code):
    assert response.status_code == status
    assert response.headers["content-type"] == "application/problem+json"
    body = response.json()
    assert body["request_id"] == correlation(response)
    assert body["code"] == code
    assert body["status"] == status
    assert body["type"] == "about:blank"
    assert body["title"] and body["detail"]
    assert CANARY not in response.text
    assert "Traceback" not in response.text
    operation = json.loads(CONTRACT.read_text())["paths"][LIVE]["get"]
    schema = operation["responses"]["500"]["content"]["application/problem+json"]["schema"]
    assert set(body) == set(schema["required"]) == set(schema["properties"])
    for name, spec in schema["properties"].items():
        assert type(body[name]) is {"integer": int, "string": str}[spec["type"]]


async def test_factory_and_lifespan(app):
    other = create_app(Settings(profile="development"))
    assert app.state.settings.profile == "test"
    assert other.state.settings.profile == "development"
    assert app.router is not other.router
    async with app.router.lifespan_context(app), client(app) as http:
        response = await http.get(LIVE, headers={"X-Request-ID": "a" * 32})
        assert response.status_code == 200
        assert response.headers["content-type"] == "application/json"
        assert response.json() == {"status": "ok"}
        assert correlation(response) != "a" * 32
        assert correlation(await http.get(LIVE)) != correlation(response)


async def test_head_liveness(app):
    async with client(app) as http:
        response = await http.head(LIVE)
    assert response.status_code == 200
    assert not response.content
    correlation(response)


async def test_no_service_dependencies():
    # Start a fresh interpreter so that module-level I/O cannot hide behind cached imports.
    subprocess.run(
        [
            sys.executable,
            "-I",
            "-c",
            """
import asyncio, sys
from unittest.mock import patch
from httpx import AsyncClient, ASGITransport

def guard(event, args):
    if event in {"socket.connect", "socket.bind", "socket.getaddrinfo", "sqlite3.connect"}:
        raise AssertionError(event)

async def check():
    from a2md.api import create_app
    app = create_app()
    async with app.router.lifespan_context(app), AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test.invalid"
    ) as http:
        assert (await http.get("/api/v1/health/live")).json() == {"status": "ok"}

sys.addaudithook(guard)
with patch("psycopg.connect") as connect, patch("sqlalchemy.create_engine") as engine:
    asyncio.run(check())
    connect.assert_not_called()
    engine.assert_not_called()
""",
        ],
        cwd=sys.prefix,
        check=True,
        timeout=20,
    )


@pytest.mark.parametrize(
    ("method", "path", "status", "code"),
    [
        ("GET", "/api/v1/missing", 404, "not_found"),
        ("POST", LIVE, 405, "method_not_allowed"),
        ("POST", "/validate", 422, "validation_error"),
        ("GET", "/failure", 500, "internal_error"),
        ("GET", "/conflict", 409, "http_409"),
    ],
)
async def test_safe_errors(app, caplog, method, path, status, code):
    @app.post("/validate")
    async def validate(value: int = Body()):
        return value

    @app.get("/failure")
    async def failure():
        raise RuntimeError(f"/private/{CANARY}")

    @app.get("/conflict")
    async def conflict():
        raise HTTPException(409, detail=CANARY)

    async with client(app) as http:
        response = await http.request(
            method,
            path,
            params={"example": CANARY},
            headers={
                "Authorization": CANARY,
                "Cookie": f"example={CANARY}",
                "X-Request-ID": CANARY,
            },
            json=CANARY,
        )
    assert_problem(response, status, code)
    if status == 405:
        assert {m.strip() for m in response.headers["Allow"].split(",")} == {"GET", "HEAD"}
    assert correlation(response) in caplog.text
    assert CANARY not in caplog.text


async def test_concurrent_requests(app):
    barrier = asyncio.Barrier(12)

    @app.get("/overlap")
    async def overlap(request: Request):
        before = request.state.request_id
        await asyncio.wait_for(barrier.wait(), timeout=5)
        return [before, request.state.request_id]

    async with client(app) as http:
        results = await asyncio.gather(*(http.get("/overlap") for _ in range(barrier.parties)))
    assert len({correlation(r) for r in results}) == barrier.parties
    for response in results:
        assert response.json() == [correlation(response)] * 2


async def test_openapi_contract(app):
    assert export() == CONTRACT.read_text()
    schema = app.openapi()
    assert schema == json.loads(CONTRACT.read_text())
    private = {
        "/api/v1/auth/invitation": ("post", "login_invitation"),
        "/api/v1/auth/logout": ("post", "logout"),
        "/api/v1/me": ("get", "get_me"),
        "/api/v1/workspace": ("get", "get_workspace"),
        "/api/v1/workspace/initialize": ("post", "initialize_workspace"),
    }
    assert set(schema["paths"]) == {
        LIVE,
        READY,
        *private,
        "/api/v1/artifacts/{id}",
        "/api/v1/test-operations",
        "/api/v1/operations/{id}",
        "/api/v1/artifacts/{id}/content",
    }
    assert schema["components"]["securitySchemes"]["Session"]["in"] == "cookie"
    for path, (method, op_id) in private.items():
        spec = schema["paths"][path][method]
        assert spec["operationId"] == op_id
        if op_id != "login_invitation":
            assert spec["security"] == [{"Session": []}]
        if method == "post":
            expected = {"Origin"} if op_id == "login_invitation" else {"Origin", "X-CSRF-Token"}
            assert {p["name"] for p in spec["parameters"] if p["required"]} == expected
        for code in ("401", "403", "422", "503"):
            assert set(spec["responses"][code]["content"]) == {"application/problem+json"}
    assert schema["paths"][LIVE]["head"]["operationId"] == "head_liveness"
    readiness = schema["paths"][READY]["get"]
    assert readiness["operationId"] == "get_database_readiness"
    assert "application/problem+json" in readiness["responses"]["503"]["content"]
    assert set(schema["paths"][LIVE]) == {"get", "head"}
    operation = schema["paths"][LIVE]["get"]
    assert operation["operationId"] == "get_liveness"
    assert set(operation["responses"]) == {"200", "500"}
    assert "HTTPValidationError" not in export()
    for item in operation["responses"].values():
        assert "X-Request-ID" in item["headers"]
    async with client(app) as http:
        response = await http.get(LIVE)
    ref = operation["responses"]["200"]["content"]["application/json"]["schema"]["$ref"]
    model = schema["components"]["schemas"][ref.split("/")[-1]]
    assert set(response.json()) == set(model["required"])
    assert model["properties"]["status"]["const"] == response.json()["status"]


async def test_unconfigured_database_is_unavailable(tmp_path):
    instance = create_app(Settings(profile="test", credential_dir=tmp_path))
    async with instance.router.lifespan_context(instance), client(instance) as http:
        assert_problem(await http.get(READY), 503, "service_unavailable")
        assert (await http.get(LIVE)).status_code == 200
    assert instance.state.db is None

"""The application has an explicit public asset allowlist."""

import pytest
from httpx import ASGITransport, AsyncClient

from a2md.api import create_app


@pytest.mark.anyio
async def test_shell_and_asset_boundary():
    app = create_app()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test.invalid") as c:
        shell = await c.get("/")
        assert shell.status_code == 200
        assert shell.headers["cache-control"] == "no-store"
        assert "connect-src 'self'" in shell.headers["content-security-policy"]
        assert 'type="password"' in shell.text and 'type="module"' in shell.text
        assert "app.js" not in shell.text
        for name in ["style.css", "workspace.css", "client.mjs", "workspace.mjs"]:
            r = await c.get("/assets/" + name)
            assert r.status_code == 200
            assert r.headers["x-content-type-options"] == "nosniff"
        for path in (
            "/assets/app.js",
            "/assets/backup.js",
            "/web/index.html",
            "/.git/config",
            "/.env",
            "/backend/.env",
            "/.local/data/pg_hba.conf",
            "/.local/artifacts-test/",
            "/assets/%2e%2e%2f.env",
            "/assets/../src/a2md/config.py",
            "/openapi.json",
        ):
            assert (await c.get(path)).status_code == 404
        assert app.state.db is None


@pytest.fixture
def anyio_backend():
    return "asyncio"

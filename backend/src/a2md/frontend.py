"""Serve only the authenticated shell and its buildless dependencies."""

from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

router = APIRouter(include_in_schema=False)
WEB = Path(__file__).resolve().parents[3] / "web"
FILES = {
    "style.css": WEB / "style.css",
    "workspace.css": WEB / "v1/workspace.css",
    "client.mjs": WEB / "v1/client.mjs",
    "workspace.mjs": WEB / "v1/workspace.mjs",
}
SECURITY = {
    "Content-Security-Policy": (
        "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; "
        "connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    ),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
}


@router.get("/")
def shell():
    return FileResponse(WEB / "v1/index.html", headers=SECURITY)


@router.get("/assets/{name}")
def asset(name: str):
    if name not in FILES:
        raise HTTPException(404)
    mime = "text/javascript" if name.endswith(".mjs") else "text/css"
    return FileResponse(FILES[name], media_type=mime, headers=SECURITY)

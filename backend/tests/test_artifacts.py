from types import SimpleNamespace
from uuid import uuid4

import pytest

from a2md import fixtures as fx
from a2md import storage
from a2md.api import create_app
from a2md.config import Settings


def test_policy():
    assert [fx.level(n, 100) for n in (74, 75, 89, 90)] == [
        "normal",
        "warning",
        "warning",
        "critical",
    ]
    args = (1, 0, 0, 0, fx.FREE_FLOOR + 4096, "critical")
    with pytest.raises(fx.AdmissionError, match="ordinary"):
        fx.admit(*args)
    assert fx.admit(*args, synthetic=True) == "normal"
    for total, owner, pending, reason in [
        (fx.PROFILE_LIMIT, 0, 0, "managed"),
        (fx.OWNER_LIMIT, fx.OWNER_LIMIT, 0, "owner"),
        (1, 0, 1, "physical"),
    ]:
        with pytest.raises(fx.AdmissionError, match=reason):
            fx.admit(1, total, owner, pending, fx.FREE_FLOOR + 4096, "critical", synthetic=True)
    assert fx.PROFILE_LIMIT * 2 == 64 * storage.MIB and fx.OWNER_LIMIT == 16 * storage.MIB
    assert fx.FREE_FLOOR == 10 * 1024**3


def test_traversal():
    for key in ["../outside", "/dev/null", "abc/../def", uuid4().hex]:
        with pytest.raises(storage.UnsafeStorage):
            storage.key(SimpleNamespace(id=uuid4(), storage_key=key))


def test_root_substitution(tmp_path):
    base = tmp_path.resolve()
    base.chmod(0o700)
    marker = base / "cluster"
    marker.write_text("a2md_" + uuid4().hex)
    marker.chmod(0o600)
    cfg = Settings(profile="test", credential_dir=base)
    with storage.root(cfg, initialize=True):
        pass
    original = base / "artifacts-test"
    dev = base / "artifacts-development"
    original.rename(dev)
    with pytest.raises(storage.UnsafeStorage), storage.root(Settings(credential_dir=base)):
        pass
    original.symlink_to(dev)
    with pytest.raises(OSError), storage.root(cfg):
        pass


def test_contract():
    paths = create_app().openapi()["paths"]
    item = paths["/api/v1/artifacts/{id}"]
    content = paths["/api/v1/artifacts/{id}/content"]
    assert set(item) == {"get"} and set(content) == {"get", "head"}
    for op in [item["get"], content["get"], content["head"]]:
        assert op["security"] == [{"Session": []}]
        for status in ("401", "404", "422", "503"):
            if op is content["head"]:
                assert "content" not in op["responses"][status]
            else:
                assert set(op["responses"][status]["content"]) == {"application/problem+json"}
    get = content["get"]["responses"]
    for status in ("200", "206"):
        assert set(get[status]["content"]) == {"application/octet-stream"}
    for status in ("206", "416"):
        assert "Content-Range" in get[status]["headers"]
    assert "content" not in content["head"]["responses"]["200"]

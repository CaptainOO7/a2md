import pytest
from pydantic import ValidationError

from a2md.api import create_app
from a2md.config import Settings
from a2md.worker import checksum


@pytest.mark.parametrize(
    "bad",
    [{"poll_seconds": 0}, {"lease_seconds": 2}, {"heartbeat_seconds": 6}, {"lease_seconds": 61}],
)
def test_timing(bad):
    with pytest.raises(ValidationError):
        Settings(**bad)


def test_operation_contract():
    paths = create_app().openapi()["paths"]
    creation = paths["/api/v1/test-operations"]["post"]
    read = paths["/api/v1/operations/{id}"]["get"]
    assert {p["name"] for p in creation["parameters"] if p["required"]} == {
        "Idempotency-Key",
        "X-CSRF-Token",
        "Origin",
    }
    for op in [creation, read]:
        assert op["security"] == [{"Session": []}]
        for status, rep in op["responses"].items():
            if int(status) >= 400:
                assert set(rep["content"]) == {"application/problem+json"}
            else:
                assert rep["content"]["application/json"]["schema"]["$ref"].endswith("/Operation")
    assert {"200", "202", "409", "503"} <= set(creation["responses"])
    assert "404" in read["responses"]
    other = create_app(Settings().model_copy(update={"profile": "unsupported"}))
    assert "/api/v1/test-operations" not in other.openapi()["paths"]
    with pytest.raises(KeyError):
        checksum("unknown")

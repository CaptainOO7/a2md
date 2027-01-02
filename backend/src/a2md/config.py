"""Local engineering settings. Callers explicitly select any dotenv file."""

from pathlib import Path
from typing import Literal, Self

from pydantic import Field, SecretStr, model_validator
from pydantic.types import PositiveInt
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="A2MD_", hide_input_in_errors=True, frozen=True)

    profile: Literal["development", "test"] = "development"
    http_host: Literal["127.0.0.1"] = "127.0.0.1"
    development_port: PositiveInt = 18080
    regression_port: PositiveInt = 18081
    postgres_host: Literal["127.0.0.1"] = "127.0.0.1"
    postgres_port: PositiveInt = 55432

    development_database: Literal["a2md_dev"] = "a2md_dev"
    test_database: Literal["a2md_test"] = "a2md_test"
    pool_size: int = Field(default=4, ge=1, le=8)
    timeout_seconds: int = Field(default=3, ge=2, le=10)
    session_hours: int = Field(default=8, ge=1, le=24)
    login_limit: int = Field(default=20, ge=1, le=100)
    poll_seconds: float = Field(default=1, ge=0.2, le=5)
    lease_seconds: int = Field(default=15, ge=3, le=60)
    heartbeat_seconds: float = Field(default=3, ge=0.25, le=15)
    credential_dir: Path = Path(".local")

    @property
    def database(self) -> str:
        return self.test_database if self.profile == "test" else self.development_database

    def credential(
        self, purpose: Literal["migration", "runtime", "identity", "worker"]
    ) -> SecretStr:
        path = self.credential_dir / f"{self.database}_{purpose}"
        if path.is_symlink() or not path.is_file() or path.stat().st_mode & 0o077:
            raise ValueError("Missing or insecure local database credential")
        value = path.read_text().strip()
        if not value:
            raise ValueError("Empty local database credential")
        return SecretStr(value)

    @model_validator(mode="after")
    def validate_ports(self) -> Self:
        if self.heartbeat_seconds * 3 > self.lease_seconds:
            raise ValueError("At least three heartbeat intervals must fit inside a lease")
        ports = (self.development_port, self.regression_port, self.postgres_port)
        if max(ports) > 65535 or len(set(ports)) != len(ports):
            raise ValueError("Use three distinct TCP ports in the range 1–65535")
        if self.postgres_port == 5432:
            raise ValueError("Port 5432 is reserved for the existing database")
        return self

    @property
    def http_port(self) -> int:
        return self.regression_port if self.profile == "test" else self.development_port

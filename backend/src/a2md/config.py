"""Local engineering settings. Callers explicitly select any dotenv file."""

from typing import Literal, Self

from pydantic import model_validator
from pydantic.types import PositiveInt
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="A2MD_", hide_input_in_errors=True)

    profile: Literal["development", "test"] = "development"
    http_host: Literal["127.0.0.1"] = "127.0.0.1"
    development_port: PositiveInt = 18080
    regression_port: PositiveInt = 18081
    postgres_host: Literal["127.0.0.1"] = "127.0.0.1"
    postgres_port: PositiveInt = 55432

    @model_validator(mode="after")
    def validate_ports(self) -> Self:
        ports = (self.development_port, self.regression_port, self.postgres_port)
        if max(ports) > 65535 or len(set(ports)) != len(ports):
            raise ValueError("Use three distinct TCP ports in the range 1–65535")
        if self.postgres_port == 5432:
            raise ValueError("Port 5432 is reserved for the existing database")
        return self

    @property
    def http_port(self) -> int:
        return self.regression_port if self.profile == "test" else self.development_port

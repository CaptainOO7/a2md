"""Write the deterministic API contract to standard output."""

import json

from a2md.api import create_app


def export() -> str:
    return json.dumps(create_app().openapi(), indent=2, sort_keys=True) + "\n"


if __name__ == "__main__":
    print(export(), end="")

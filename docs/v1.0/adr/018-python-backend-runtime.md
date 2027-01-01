# ADR-018 — Backend application and runtime

- **Status:** Accepted (owner approved A02.1–A02.10)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3](../core-domain-model-and-consistency-requirements.md), [Phase 2](../deployment-workload-and-operational-requirements.md), [Phase 1](../requirements-and-architectural-principles.md)

## Context and alternatives

Python-first maintainability, existing REST dependencies and the required mix of short interactive requests with durable, bounded background workloads favor a lightweight typed Python backend. Compare FastAPI with Django/DRF and Flask; avoid JVM-based recommendations based on unrelated maintainer assumptions.

## Decision

- A02.1–A02.3: Python/FastAPI; CPython 3.14 preferred, 3.13 qualified fallback, pin exact patch after dependency qualification. Use typed domain dataclasses, enums and Protocol boundaries pragmatically; Pydantic for boundary validation, not as a requirement for every domain object.
- A02.4–A02.6: Synchronous domain logic and persistence initially; use asynchronous I/O where helpful, with explicit isolation of blocking work. Uvicorn serves the API; a separate durable Python worker executes background work, never relying on request-lifetime background callbacks for persistence.
- A02.7: Domain-oriented package structure (conceptual): api, identity, document, artifact, conversion, content, verification, approval, delivery, history, operations, infrastructure, worker. One codebase, no excessive abstraction.
- A02.8–A02.10: uv with pyproject.toml and uv.lock, qualified reproducible offline wheelhouse or prebuilt artifacts. Candidate libraries include markdown-it-py, difflib, pypdf/PyMuPDF (licensing qualification), python-pptx and Pillow; HTTPX selected in A06. No local OCR or inference. Bound streaming and isolate expensive parsing. pytest and Ruff; qualify Pyright versus mypy and exact dependency versions.

## Consequences and verification

Simpler maintenance and deployment for the owner. I/O and CPU boundaries must be measured; synchronous persistence cannot block an asynchronous event loop. Exact runtime compatibility and dependency/license review remain acceptance gates.

Validate through the Phase 4 acceptance catalog, Phase 3 consistency invariants and W06/W07 workload/recovery objectives. No tests are claimed to have passed here. Implementation requires detailed contract and approved milestone scope.

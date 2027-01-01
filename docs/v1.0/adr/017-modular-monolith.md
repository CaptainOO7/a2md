# ADR-017 — Overall architectural style

- **Status:** Accepted (owner approved A01.1–A01.7)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3](../core-domain-model-and-consistency-requirements.md), [Phase 2](../deployment-workload-and-operational-requirements.md), [Phase 1](../requirements-and-architectural-principles.md)

## Context and alternatives

A departmental-scale workload, remote inference and a personal preparation workflow do not warrant distributed business ownership. Consider a tightly coupled monolith, modular monolith and microservices.

## Decision

- A01.1–A01.3: Adopt a modular monolith, one backend codebase with explicit domain module boundaries and shared consistency mechanisms. Keep API and independently running durable worker roles separate; initially deploy on one host.
- A01.4–A01.7: Bound and isolate workload resources, use explicit inter-module contracts and retain independent execution/deployment scalability where useful. Scale vertically and separate components only on measured demand. No default microservices, event-sourcing platform or distributed infrastructure.

## Consequences and verification

Shared persistence supports local atomic invariants; enforce module ownership rather than coupling business logic to transport or persistence. Independent runtime roles permit restarting or scaling execution without changing frontend behavior. A single host is a failure domain, addressed in A10 and W07.

Validate through the Phase 4 acceptance catalog, Phase 3 consistency invariants and W06/W07 workload/recovery objectives. No tests are claimed to have passed here. Implementation requires detailed contract and approved milestone scope.

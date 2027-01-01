# ADR-046 — Development environment and engineering workflow

- **Status:** Accepted (owner approved P02.1–P02.14)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 7 formal design](../incremental-implementation-roadmap-and-acceptance-strategy.md), [Architecture index](../README.md), [Milestone register](../implementation-milestone-register.md).

## Context and alternatives

Use native Python-first workflow and real home substitutes, not corporate access or simulated production claims. TokenHub model entitlement, Immich/Trilium authorized references and provider versions are qualification tasks.

## Decision

- P02.1: Primary development macOS ARM64 on MacBook Air M1, native Python/FastAPI/uv, PostgreSQL and existing buildless frontend; company T14 remains later test reference.
- P02.2: Native uv-managed app and worker, dedicated local PostgreSQL (container preferred if available, native acceptable); no full containerized dev requirement.
- P02.3: Official MinerU Cloud API first real conversion on synthetic/nonconfidential sources; cloud API/limits distinct from enterprise self-hosted contract; qualify actual requests/results.
- P02.4: Paperless-ngx API home surrogate for original storage and retrieval, not S3-equivalent; no direct underlying file access.
- P02.5: Trilium ETAPI home surrogate for note destination, creation/content verification and references; dedicated testing subtree; qualify installed version.
- P02.6: Unified WS interface with composite home adapter: Trilium for Markdown, Paperless for originals, Immich for extracted images (owner refinement); no key in links, qualify durable authorized image references after local cleanup; enterprise adapter later.
- P02.7: Home integration M2 real conversion, review/approve, Paperless original, Immich assets, Trilium note, complete receipt, local cleanup/history; no claim enterprise WS compatibility.
- P02.8: Invitation-code identity in dev/home only (owner refinement): separate revocable code per test principal, protected verifiers, ordinary session, stable owner, no shared impersonation or production mock. TokenHub available for real home AI tests (owner clarification), dedicated a2md credential/budget and synthetic content, qualify capability and use controlled fixtures for unsupported faults.
- P02.9: Modular monolith logical API/domain/services/persistence/artifacts/jobs/adapters boundaries, migration/test/config scripts; inspect existing layout, do not relocate accepted assets unnecessarily.
- P02.10: Environment profiles local-test/home/x240/intranet; versioned sanitized config templates, uv lock, reproducible commands; no raw secrets, addresses or private artifact paths in public Git.
- P02.11: Native local implementation first; production-oriented Dockerfile after local functional acceptance, verify target architecture (Mac ARM64 vs Linux x240) and compatibility; no required container builds every milestone.
- P02.12: Independent x240 Compose application with API/frontend, worker, PostgreSQL, maintenance and dedicated persistent volumes; reuse existing services only via APIs; avoid disrupting them.
- P02.13: Distinct E1 MacBook development, E2 x240 home integration, E3 company qualification. M0–M6 independent of company intranet, no actual employee data or credentials in home tests; M7 only corporate dependency.
- P02.14: Approved scope to feature branch, implementation, deterministic/integration/browser tests, evidence, owner acceptance, merge and verified mirror.

## Consequences and verification

See the milestone register and approved acceptance requirements. All M0–M6 work independent of corporate services, with synthetic/nonconfidential data, bounded live tests and actual home-service qualification. M7 handles actual enterprise integration and production gates. No implementation or tests authorized by this ADR alone; owner authorization and evidence required for each milestone.

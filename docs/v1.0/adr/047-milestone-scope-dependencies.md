# ADR-047 — Detailed milestone scope and dependencies

- **Status:** Accepted (owner approved P03.1–P03.8)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 7 formal design](../incremental-implementation-roadmap-and-acceptance-strategy.md), [Architecture index](../README.md), [Milestone register](../implementation-milestone-register.md).

## Context and alternatives

Scope and gates defined in milestone register. All M0–M6 depend only on local/home or authorized public substitute services; corporate data and reports not required.

## Decision

- P03.1: M0 reproducible local foundation: uv Python/FastAPI, initial API boundary, PostgreSQL/Alembic, invitation-code authentication and two private test owners, managed artifact registration/retrieval, durable worker with representative test job, restart evidence and test foundations. No real conversion needed.
- P03.2: M1 single valid PDF import, retain source, real MinerU Cloud job/attempt polling, retrieve/validate/persist Markdown and required image artifacts, basic library/progress, recover browser/restart/failure, two-owner isolation.
- P03.3: M2 minimum complete PDF workflow: source preview, edit/save/checkpoint, basic deterministic/human review, exact revision approval, original to Paperless if selected, required images to Immich, Trilium note, confirmed package and authorized references survive cleanup; partial/uncertain retry safe, same-owner history, no cross-owner signal.
- P03.4: M3 required PDF/PPT/PPTX/image formats, qualified conversion profiles and large-source splitting if needed, batch max100, fair sequential owner execution, cancellation/retry/recovery, coverage and source integrity; provider limits distinct from product envelope.
- P03.5: M4 R04 revision history/compare/restore/reconversion, R05 granular invalidation, qualified source mapping, P0/P1/P2 inspection, TokenHub home integration with actual permitted text and qualified VLM where available; explicit evidence, findings and approval context, no model mutation/approval or silent privilege fallback.
- P03.6: M5 complete library/search/collections/tags, archive/Trash/restore/retention warnings/deletion, preferences/notifications/quotas, advanced delivery conflict/recovery/batches/history and basic ops, protected work and no downstream delete.
- P03.7: M6A local complete functional acceptance: regression, real home tests, performance, durability and coordinated restore; M6B Dockerfile/Compose, x240 verified target, persistent volumes, migrations, full workflow and no disruption to existing services; home functional release candidate.
- P03.8: M7 actual identity/MinerU/AI/WS adapters, centralized intranet deployment, capacity/performance, corporate security, independent backups/recovery, primary browsers and restricted authorized pilot; no incomplete core functionality left to M7.

## Consequences and verification

See the milestone register and approved acceptance requirements. All M0–M6 work independent of corporate services, with synthetic/nonconfidential data, bounded live tests and actual home-service qualification. M7 handles actual enterprise integration and production gates. No implementation or tests authorized by this ADR alone; owner authorization and evidence required for each milestone.

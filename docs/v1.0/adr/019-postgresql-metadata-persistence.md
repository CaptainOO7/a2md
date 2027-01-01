# ADR-019 — Metadata persistence and database

- **Status:** Accepted (owner approved A03.1–A03.13)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3](../core-domain-model-and-consistency-requirements.md), [Phase 2](../deployment-workload-and-operational-requirements.md), [Phase 1](../requirements-and-architectural-principles.md)

## Context and alternatives

Compare SQLite, PostgreSQL and document databases. Concurrent jobs, durable state, owner-scoped references and multi-entity consistency favor a relational server database.

## Decision

- A03.1–A03.4: PostgreSQL, one database per environment, relational normalized core with selective versioned JSONB for non-authoritative provider metadata/configuration. Persist Markdown draft and full immutable revision snapshots as TEXT. Binary originals and assets use A04; do not store giant binary blobs or replace relational invariants with JSON.
- A03.5–A03.7: Use database constraints, owner-aware references and server-side authorization; evaluate row-level security in Phase 6, not as a substitute for ownership validation. Short READ COMMITTED transactions with explicit locks/optimistic versions/unique constraints as needed; no remote service calls in database transactions. Atomic admission, authoritative publication and receipt transitions according to DM09.
- A03.8–A03.9: SQLAlchemy 2.x ORM plus Core/explicit SQL where justified, Psycopg 3 synchronous initially. Session per unit of work, bounded pools; do not share sessions across concurrent requests/worker steps.
- A03.10–A03.11: Separate UUID identities and SHA-256 fingerprints, UTC persisted timestamps, reviewed Alembic migrations. Initial entity/table candidates are conceptual (not final schema): users, source identities, documents, artifacts/references, batches, conversion jobs/attempts/results, drafts/revisions, mappings, verification runs/results/findings/decisions, approval, delivery and history. Model actual consistency groups and supporting tables in detailed design.
- A03.12–A03.13: Coordinate logical database backups with artifact recovery manifests; evaluate physical backup/PITR if RPO/RTO cannot be demonstrated. Conventional measured indexes first, no default partitioning or read replicas. Search selection A09.

## Consequences and verification

Transactional invariants and searchable data share one authority; avoid long transactions and unbounded query/text costs. Database DDL, exact constraints, index choices, backup mechanism and version are not yet implementation contracts.

Validate through the Phase 4 acceptance catalog, Phase 3 consistency invariants and W06/W07 workload/recovery objectives. No tests are claimed to have passed here. Implementation requires detailed contract and approved milestone scope.

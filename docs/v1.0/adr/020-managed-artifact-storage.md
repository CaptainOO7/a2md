# ADR-020 — Original document and artifact storage

- **Status:** Accepted (owner approved A04.1–A04.13)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3](../core-domain-model-and-consistency-requirements.md), [Phase 2](../deployment-workload-and-operational-requirements.md), [Phase 1](../requirements-and-architectural-principles.md)

## Context and alternatives

Compare binary database storage, managed local filesystem and object storage. Local durable files satisfy the initial single-host deployment; WS storage is accessible only via authorized WS APIs, never direct S3 access.

## Decision

- A04.1–A04.3: Managed persistent Linux filesystem for binary artifacts, PostgreSQL for metadata and Markdown. Narrow storage interface for store/open/ranged reads/stat/delete/local materialization; opaque server-generated UUID-based relative keys, original filenames only as metadata. SHA-256 byte integrity and user-scoped duplicate lookup; no cross-user physical deduplication. Share immutable artifact references within the owner's document/revisions.
- A04.4–A04.6: Individual bounded streaming uploads with type/size/hash validation, capacity reservation, retry safety and independent batch outcomes. Verify actual byte fingerprint, not caller claims. Resumable uploads conditional on qualification. Stage on same filesystem; durable no-clobber publication and file/directory durability before metadata acceptance; reconcile orphan/missing files, no acknowledged reference to an unpublished file.
- A04.7–A04.9: Classify immutable original, conversion results and required mapping evidence as retained; preview/cache/staging regenerable or transient. Authorized read/range routes and lazy previews; no direct static access or user-supplied paths. Per-user and global quotas/reservations; 75% warning, 90% critical, admission protects existing work. Actual capacity not selected.
- A04.10–A04.11: Reference-aware garbage collection; atomic eligibility preventing new references, active operation/download/backup pins as applicable, logical disposal then recoverable physical cleanup. Protect uncertain delivery and previous accepted results during reconversion.
- A04.12–A04.13: Coordinated backup manifest pins referenced immutable files at the database recovery point; independent backup required. Separate logical persistent paths, not ephemeral container filesystem; future object storage only if justified.

## Consequences and verification

No distributed transaction between database and files; publication and cleanup recoverable across crashes. Measure capacity amplification, preview and transfer limits; avoid direct paths and cross-user correlation. W04/DM08 retention and disposal semantics apply.

Acceptance: ST01–ST14 in the [Phase 4 acceptance catalog](../system-architecture-and-technology-selection.md#4-architectural-acceptance-catalog). No tests are claimed to have passed here. Implementation requires detailed contract and approved milestone scope.

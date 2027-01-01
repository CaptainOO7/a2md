# ADR-029 — Document import and source artifacts

- **Status:** Accepted (owner approved API03.1–API03.14)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 5 API and frontend integration design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md)

## Context and alternatives

Alternatives: synchronous upload+conversion, direct S3 access, staged import. Adopt staged, owner-scoped streaming and validation; provider limits are separate from product source limits.

## Decision

- API03.1: Separate import intent from document; support local upload and authorized WS reference through WS API only.
- API03.2: POST /imports returns 201 for local intent, 202 for WS retrieval; no auto-convert.
- API03.3: PUT /imports/{id}/content streams raw whole-file body; 202 after durable bytes and validation intent. Reserve capacity before receipt.
- API03.4: Validate supported types, actual bytes and SHA-256; product maximum 200,000,000 bytes and 1,000 pages/slides; reject corrupt/encrypted sources with actionable error; actual provider limits separately qualify.
- API03.5: Import states awaiting_content, queued, transferring, validating, awaiting_decision, succeeded, failed, cancelled, expired; distinguish document_created, existing_document_selected, previous_delivery_selected outcomes.
- API03.6: GET /imports/{id}; POST /imports/{id}/resolve, /cancel, /retry. Retry whole file initially, not overwrite acknowledged source.
- API03.7: Owner-only duplicate lookup by verified content fingerprint; no cross-user signals or physical dedup.
- API03.8: Duplicate decision: resume active/archived, explicitly restore Trash, return prior delivery link or explicitly reprocess as new document.
- API03.9: POST /import-batches, GET /import-batches/{id}, POST /import-batches/{id}/cancel; at most 100 independent file intents.
- API03.10: Atomic source registration and document creation after validation; staged bytes separate with short expiration; no partially registered source.
- API03.11: GET /documents/{id}/source exposes immutable metadata and authorized representations, not storage paths.
- API03.12: POST /documents/{id}/source/preview-jobs for independent preview generation.
- API03.13: GET /artifacts/{id}; GET/HEAD /artifacts/{id}/content authorized range support 206/416; no direct filesystem or WS S3 access.
- API03.14: Keep original immutable, preview independent, transfer/time/capacity checks and cleanup recoverable; source retention follows lifecycle/handover.

## Consequences and verification

IMT01–IMT30 (30): admission, streaming/limits, hash, same-owner duplicate, WS import, validation, batch, artifact range, interruption and cleanup. See the formal design acceptance traceability and release gates. No execution results claimed. Cross-cutting identity, conditional mutation, durable admission, authorization and compatibility requirements apply. Exact schemas and implementation are subject to subsequent approved scope; Phase 6 security/reliability and benchmark-dependent inputs remain open.

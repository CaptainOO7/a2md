# ADR-004 — Authoritative document storage and handover

- **Status:** Accepted (owner decision D04)
- **Decision date:** 2026-12-30
- **Baseline:** [V1.0 requirements and architectural principles](../requirements-and-architectural-principles.md)

## Context

WS is the permanent documentation destination. Its internal object storage is accessible to a2md only through WS APIs. A2md is not a permanent knowledge repository.

## Decision

**D04.1:** WS storage only via WS APIs.

**D04.2:** Durable a2md originals until explicit permanent deletion or confirmed handover.

**D04.3:** Do not retain working Markdown bodies/revision history after handover; keep lightweight user-scoped source/processing/delivery history and WS links.

**D04.4:** Deliver original binary as a WS attachment/link alongside the generated Markdown document.

**D04.5:** Use independent a2md-managed durable working storage; physical technology unselected.

**D04.6:** Clean up automatically only after the WS document, associated original and durable local delivery record are confirmed. Retain data on failure/ambiguity; cleanup retry must not redeliver.

**D04.7:** Allow explicit reprocessing of already delivered content; do not silently overwrite WS edits.

**D04.8:** Strict current-user duplicate detection and history; identical files uploaded by other users are irrelevant and undisclosed. Prefer content fingerprints over filenames (exact algorithm deferred).

## Alternatives considered

- Retain permanent independent originals and Markdown: duplicates WS storage/ownership.
- Direct access to shared S3 bucket: unavailable in the target integration.
- WS-managed working storage: unnecessary dependence on WS for incomplete preparation.
- Independent durable preparation storage with terminal WS handover: selected.

## Consequences

Changes V0.x Markdown-only simulated synchronization to complete handover. WS is authoritative for subsequent edits; no reverse sync. Direct download is not handover. History remains useful without content. Same-user reprocessing may create a new attempt; a stale/unavailable link permits retry or reprocessing as appropriate. Preserve soft approval gate. Do not conflate remote delivery success with cleanup success. No cross-user deduplication/reuse is required.

## Follow-up / verification

Define fingerprint and metadata schema, revision snapshots, attachment/embedded asset behavior, idempotent WS reconciliation and cleanup/backup deletion semantics. Verify partial failure, restarts, duplicate detection, reprocessing, and no cross-user disclosure.

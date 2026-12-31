# ADR-004 — Authoritative document storage and handover

- **Status:** Accepted (owner decision D04); retention amended by W04; handover scope clarified by DM08.3
- **Decision date:** 2026-12-30
- **Baseline:** [V1.0 requirements and architectural principles](../requirements-and-architectural-principles.md)

## Context

WS is the permanent documentation destination. Its internal object storage is accessible to a2md only through WS APIs. A2md is not a permanent knowledge repository.

## Decision

**D04.1:** WS storage only via WS APIs.

**D04.2 (original decision, amended by W04 below):** Durable a2md originals until explicit permanent deletion or confirmed handover.

**D04.3:** Do not retain working Markdown bodies/revision history after handover; keep lightweight user-scoped source/processing/delivery history and WS links.

**D04.4:** Deliver original binary as a WS attachment/link alongside the generated Markdown document by default; explicit Markdown-only delivery permitted by approved DM08.3. All required referenced assets must be delivered.

**D04.5:** Use independent a2md-managed durable working storage; physical technology unselected.

**D04.6:** Clean up automatically only after the complete selected WS package (note, required assets, source attachment when selected) and durable local delivery record are confirmed. Retain data on failure/ambiguity; cleanup retry must not redeliver.

**D04.7:** Allow explicit reprocessing of already delivered content; do not silently overwrite WS edits.

**D04.8:** Strict current-user duplicate detection and history; identical files uploaded by other users are irrelevant and undisclosed. Prefer content fingerprints over filenames (exact algorithm deferred).

## Alternatives considered

- Retain permanent independent originals and Markdown: duplicates WS storage/ownership.
- Direct access to shared S3 bucket: unavailable in the target integration.
- WS-managed working storage: unnecessary dependence on WS for incomplete preparation.
- Independent durable preparation storage with terminal WS handover: selected.

## Consequences

Changes V0.x Markdown-only simulated synchronization to complete handover. WS is authoritative for subsequent edits; no reverse sync. Direct download is not handover. History remains useful without content. Same-user reprocessing after delivery creates a new managed document under the same source identity; a stale/unavailable link permits retry or reprocessing as appropriate. Preserve soft approval gate. Do not conflate remote delivery success with cleanup success. No cross-user deduplication/reuse is required.

## Approved Phase 2 amendment — W04 retention and W07 backups

The only superseded portion of D04 is its original indefinite retention rule for inactive unfinished work. Durable originals and working revisions remain protected until explicit permanent deletion, confirmed handover, or staged expiration under W04.

- Normal inactivity window: 30 days from last meaningful preparation activity; send reminder then allow seven days to resume or extend.
- Move eligible inactive documents to Trash after grace; retain Trash entries for 30 days and notify seven days before permanent deletion. Restore renews the window. Explicitly archived documents are exempt from inactivity expiry but count against quotas.
- Protect running conversion/delivery and incomplete/uncertain handover. Never delete WS assets through a2md lifecycle operations. Successfully delivered content is cleaned up only after a confirmed complete handover and durable receipt; cleanup retry is not redelivery.
- Configurable per-user quota and global protection; clean abandoned temporary files; retain lightweight user-scoped history long term with user-controlled history deletion.
- W07: independent backup storage, 14-day backup retention, automated integrity checks, 4-hour disaster RPO/RTO targets, restore reconciliation before background work resumes. Backup copies may persist until expiry; do not resurrect expired, permanently deleted or delivered working content into ordinary workspaces. No existing permitted backup infrastructure is available; provision it before production.
- This amendment preserves all other D04 decisions including source immutability, user isolation, terminal WS handover and explicit reprocessing.

See the [Phase 2 requirements](../deployment-workload-and-operational-requirements.md) for approved policies and remaining design gates.

## Approved Phase 3 amendment — DM08.3

The selected package includes the original by default; employees may explicitly choose Markdown-only handover. This does not waive required asset delivery, confirmation, terminal ownership transfer or local cleanup. Original bytes are removed locally even if not selected, after confirmed complete selected-package handover. See [ADR-015](015-ws-handover-and-cleanup.md). DM01 clarifies reprocessing creates a new managed document after delivery; reconversion while active creates a new job within the same document.

## Follow-up / verification

Define fingerprint and metadata schema, revision snapshots, attachment/embedded asset behavior, idempotent WS reconciliation and cleanup/backup deletion semantics. Verify partial failure, restarts, duplicate detection, reprocessing, and no cross-user disclosure.

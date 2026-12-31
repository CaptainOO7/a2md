# ADR-015 — WS delivery, cleanup and history

- **Status:** Accepted (owner decision DM08)
- **Decision date:** 2026-12-31
- **Baseline:** [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md), [Phase 1](../requirements-and-architectural-principles.md), [Phase 2](../deployment-workload-and-operational-requirements.md)

## Context and alternatives

Continuous synchronization, direct object storage and automatic overwrites contradict WS ownership. Recoverable one-way handover with independently retryable cleanup avoids duplicate content and destructive downstream changes.

## Decision

- DM08.1–DM08.2: Distinct delivery job/payload/attempt/receipt, cleanup job and source processing history. One WS platform, multiple authorized logical destinations, discovered via WS APIs; recheck permissions at execution.
- DM08.3–DM08.4: Freeze revision, title, destination, asset manifest, integrity, user, conflict policy and quality acknowledgment. Original attachment enabled by default, explicit Markdown-only allowed; required referenced assets always delivered. Upload via WS APIs only, transform references to durable WS-native assets without changing substantive content. Disclose unsupported transformations. Verification/revisions internal, not published by default.
- DM08.5: Distinguish source duplicates, name conflicts and retries. Rename, unique suffix, alternate destination or cancel; no ordinary overwrite, merge or reverse sync. Same-job recovery update only with established identity and concurrent modification protection.
- DM08.6–DM08.7: Durable phases QUEUED, PREPARING, UPLOADING, PUBLISHING, CONFIRMING, RECONCILING, SUCCEEDED, FAILED, CANCELLED (safe abandonment). Persist intent, stable idempotency identity, remote asset IDs and progress; reconcile uncertain publication before retry; manual intervention if unsafe; never delete published note to cancel. Track staging objects.
- DM08.8–DM08.10: Confirm complete selected package (note, destination, required assets, original if selected, integrity/access as supported), persist receipt, terminate preparation. Freeze conflicting mutations in flight. Independent automatic cleanup after durable receipt and history, no active dependency or uncertainty, reference-aware deletion. Cleanup failure is not delivery failure; never redeliver to clean up. Download alone not handover. Remove original even when explicitly omitted from selected delivery; user must understand that choice.
- DM08.11–DM08.13: User-scoped source ledger with fingerprint, filename/type/size, preparation identity, delivery time, WS ID/URL/destination, original attachment and approval summary. Multiple independent historical deliveries allowed; no retained document bodies. Same-user reimport shows active work or history and explicit reprocess; others invisible. On-demand WS link resolution, no continuous monitoring or recreation; history deletion local only.
- DM08.14–DM08.16: Independent delivery scheduling (default one per user, global capacity benchmark-dependent). Batch independently handles each job and excludes hard blockers; acknowledge exact unapproved payloads; no rollback of success. WS capability benchmark required. Adopt DI-01–DI-18.

## Consequences and verification

The following DI invariants are binding. Validate them with the cross-entity acceptance baseline before production.

| ID | Invariant |
|---|---|
| DI-01 | Delivery job belongs to one user-owned document. |
| DI-02 | Accepted delivery references fixed immutable revision/payload. |
| DI-03 | Authorized WS interfaces only. |
| DI-04 | No competing active delivery jobs for same document. |
| DI-05 | Retries preserve logical delivery identity. |
| DI-06 | Reconcile uncertainty before unsafe retry. |
| DI-07 | Published assets do not depend on temporary a2md storage. |
| DI-08 | Successful handover requires durable complete selected package confirmation. |
| DI-09 | Unapproved delivery explicit acknowledgment. |
| DI-10 | Confirmed delivery terminates preparation. |
| DI-11 | Mutations cannot conflict with active handover. |
| DI-12 | Cleanup cannot precede durable handover confirmation. |
| DI-13 | Cleanup failure cannot reverse success or trigger duplicate delivery. |
| DI-14 | Local deletion never automatically deletes WS knowledge. |
| DI-15 | History strictly user scoped. |
| DI-16 | Reprocessing creates new preparation document. |
| DI-17 | Published content never automatically overwritten by later preparation. |
| DI-18 | Remove delivered Markdown and detailed history under approved retention. |

 
Further details and remaining evidence gates are recorded in the [Phase 3 requirements](../core-domain-model-and-consistency-requirements.md). Approval does not authorize implementation.

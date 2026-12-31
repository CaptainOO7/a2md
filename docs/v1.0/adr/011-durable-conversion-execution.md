# ADR-011 — Conversion jobs, attempts and batches

- **Status:** Accepted (owner decision DM04)
- **Decision date:** 2026-12-31
- **Baseline:** [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md), [Phase 1](../requirements-and-architectural-principles.md), [Phase 2](../deployment-workload-and-operational-requirements.md)

## Context and alternatives

Simple mutable task status loses attempt history; exactly-once external execution cannot be promised. Durable intent, attempt identity and reconciliation protect logical outcomes.

## Decision

- DM04.1–DM04.2: Separate Document, logical Conversion Job, execution Attempt, immutable Result, and coordination Batch. Retry creates another attempt with frozen source/settings; reconvert or change settings creates another job; delivered-source reprocessing creates another document.
- DM04.3: Job states QUEUED, RUNNING, CANCELLATION_REQUESTED, RECONCILING, SUCCEEDED, FAILED, CANCELLED. Retry from failed/cancelled requeues; separate attempt history. Success requires retrieved, validated and durable artifacts, not merely MinerU success.
- DM04.4: Persist intent before remote submission; unique attempt identity, remote task ID where available, reconcile ambiguity before resubmitting, reject competing/stale results, resume after restart.
- DM04.5: Default one running conversion per user, FIFO and fair global scheduler; configurable global capacity after shared-service benchmark; unresolved remote executions conservatively count toward capacity; no simultaneous active conversion jobs for same document.
- DM04.6: Batch membership immutable after submission; independent validation and jobs; derived progress, continue after failure, bulk cancel/retry unfinished/failed jobs as appropriate.
- DM04.7: Distinguish logical cancellation (no publication/adoption) from physically confirmed termination; track remote work if cancellation unsupported. Preserve previous usable result; resolve races deterministically.
- DM04.8–DM04.10: Classify invalid/unsupported input, temporary failures, overload, ambiguous execution, result validation and unknown errors; bounded backoff for recoverable failures, reconcile ambiguous execution, manual intervention if required. Adopt CI-01–CI-12. Timeouts, retry limits, progress, remote cancellation/idempotency and capacity depend on evidence.

## Consequences and verification

The following CI invariants are binding. Validate them with the cross-entity acceptance baseline before production.

| ID | Invariant |
|---|---|
| CI-01 | Every job belongs to one user-owned document. |
| CI-02 | Every attempt belongs to one job. |
| CI-03 | Logical job inputs/configuration immutable after submission. |
| CI-04 | Successful job has exactly one authoritative result. |
| CI-05 | Failed/cancelled attempts cannot overwrite valid results. |
| CI-06 | At most one active logical conversion job per document. |
| CI-07 | Batch membership creates no transactional dependency. |
| CI-08 | Restart does not lose acknowledged requests. |
| CI-09 | Uncertain external execution cannot trigger uncontrolled duplicate submissions. |
| CI-10 | Conversion completion does not imply review, verification, approval or delivery. |
| CI-11 | Human-edited Markdown never silently replaced by reconversion. |
| CI-12 | Remote success alone insufficient for local success. |

 
Further details and remaining evidence gates are recorded in the [Phase 3 requirements](../core-domain-model-and-consistency-requirements.md). Approval does not authorize implementation.

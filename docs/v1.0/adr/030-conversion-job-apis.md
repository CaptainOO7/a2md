# ADR-030 — Conversion jobs, attempts and batches

- **Status:** Accepted (owner approved API04.1–API04.15)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 5 API and frontend integration design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md)

## Context and alternatives

Alternatives: synchronous RPC, remote job directly exposed, local durable job abstraction. Use local authority, separate attempts/results and fair execution.

## Decision

- API04.1: GET /conversion-profiles exposes qualified profiles, subject to actual service capability.
- API04.2: POST /conversion-jobs freezes document_id, source_id, mode and profile_id; 202 after durable admission; initial vs reconversion.
- API04.3: GET /conversion-jobs and /conversion-jobs/{id} expose own jobs only.
- API04.4: Job states queued, running, cancellation_requested, reconciling, succeeded, failed, cancelled; stage/progress separate; unknown percent null, no invented ETA.
- API04.5: Fair eligible FIFO; initially one remote conversion per owner, global safe capacity pending; no other owner's queue information.
- API04.6: POST /conversion-jobs/{id}/cancel records logical cancellation; physical execution/late result protection separate, release capacity only when safe.
- API04.7: POST /conversion-jobs/{id}/retry reuses frozen intent; re-download/normalize retained result when possible; new physical attempt only when needed and safe.
- API04.8: Reconcile uncertain submission/remote state before unsafe repeat; retain source and recovery evidence.
- API04.9: GET /conversion-jobs/{id}/attempts and GET /conversion-attempts/{id}; distinct physical attempts and recovery work.
- API04.10: GET /conversion-results/{id} metadata; result immutable and separate from draft.
- API04.11: Auto-adopt initial result only if current eligible document has no draft; reconversion produces candidate, never overwrites existing edits.
- API04.12: POST /conversion-batches max 100; durable immutable membership and explicit per-item admission failures.
- API04.13: GET /conversion-batches and /conversion-batches/{id}; GET /conversion-batches/{id}/jobs; bounded, honest aggregates.
- API04.14: POST /conversion-batches/{id}/cancel, /retry; independently eligible items, no rollback or duplicate successful jobs.
- API04.15: Preserve browser independence, restart recovery, cancellation and retry semantics; no job action deletes source.

## Consequences and verification

CVT01–CVT30 (30): durable admission, fair scheduling, attempts, cancellation, uncertainty, late result, batch/retry and adoption. See the formal design acceptance traceability and release gates. No execution results claimed. Cross-cutting identity, conditional mutation, durable admission, authorization and compatibility requirements apply. Exact schemas and implementation are subject to subsequent approved scope; Phase 6 security/reliability and benchmark-dependent inputs remain open.

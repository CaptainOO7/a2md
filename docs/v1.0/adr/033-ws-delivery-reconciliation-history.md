# ADR-033 — WS delivery, conflict resolution and history

- **Status:** Accepted (owner approved API07.1–API07.16)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 5 API and frontend integration design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md)

## Context and alternatives

Alternatives: publish directly, overwrite existing notes, durable frozen handover with reconciliation. Use the latter and independent cleanup; WS capability benchmark pending.

## Decision

- API07.1: GET /ws/destinations and /ws/destinations/{id}: opaque authorized discovery; revalidate permission and target at use, no direct S3 access.
- API07.2: POST /delivery-plans with document, expected draft/quality context, destination, title and include_original (default true); no remote write.
- API07.3: Original omission explicitly acknowledged, still removed locally after confirmed package; all required referenced assets included, no internal evidence by default.
- API07.4: POST /delivery-jobs validates plan/context/acknowledgments, checkpoints and durably freezes package (202); no implicit approval, protected from conflicting mutation.
- API07.5: GET /delivery-jobs and /delivery-jobs/{id}; states queued, preparing, uploading, publishing, confirming, reconciling, succeeded, failed, cancelled; conflict independent, honest progress.
- API07.6: GET /delivery-jobs/{id}/attempts and /delivery-attempts/{id}; durable external side-effect evidence and staged assets tracked.
- API07.7: POST /delivery-jobs/{id}/retry: reuse intent, reconcile uncertain side effects before repeat, no ordinary overwrite or merge.
- API07.8: POST /delivery-jobs/{id}/cancel: logical cancel, preserve published remote note, reconcile uncertainty before cleanup.
- API07.9: POST /delivery-jobs/{id}/conflict-decisions with conflict ID; rename/suffix/alternate/cancel, no overwrite; revalidate target; cannot change uncertain target.
- API07.10: Same-job recovery protects known remote identity and concurrent downstream edits; do not overwrite independent WS modifications.
- API07.11: GET /delivery-jobs/{id}/receipt: durably confirmed selected package, WS note/destination, required assets and original if selected, actual evidence.
- API07.12: Confirmed receipt atomically establishes terminal preparation and lightweight history/cleanup intent; WS authoritative afterward.
- API07.13: GET /delivery-jobs/{id}/cleanup with pending/running/completed/failed; retry cleanup independently, no redelivery; retained content removed safely including original/revisions.
- API07.14: GET /history/source-deliveries and /history/source-deliveries/{id}; owner-only source fingerprint metadata, GET /history/source-deliveries/{id}/ws-link on demand.
- API07.15: DELETE /history/source-deliveries/{id} deletes local history only, removes duplicate lookup if no other record; internal recovery markers cannot recreate visible history; never delete WS note.
- API07.16: POST /delivery-batches (max 100), GET /delivery-batches/{id}, POST /delivery-batches/{id}/cancel, /retry; independent per-document exact acknowledgment, no auto approval or rollback.

## Consequences and verification

DLT01–DLT34 (34): destination, freeze, conflicts, attempts, uncertain publication, selected package receipt, cleanup, dedup history and batch. See the formal design acceptance traceability and release gates. No execution results claimed. Cross-cutting identity, conditional mutation, durable admission, authorization and compatibility requirements apply. Exact schemas and implementation are subject to subsequent approved scope; Phase 6 security/reliability and benchmark-dependent inputs remain open.

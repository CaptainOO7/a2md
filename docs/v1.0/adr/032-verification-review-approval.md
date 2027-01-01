# ADR-032 — Verification, review and approval

- **Status:** Accepted (owner approved API06.1–API06.16)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 5 API and frontend integration design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md)

## Context and alternatives

Alternatives: implicit approval, blocking all unverified content, explicit quality confirmation with soft warnings and hard technical guards. Adopt explicit revision/context-bound records.

## Decision

- API06.1: GET /verification-profiles exposes deterministic and authorized optional AI profiles, including availability separately.
- API06.2: POST /verification-plans with current saved draft version, full/stale_and_unassessed/selected_scope; explain reuse/coverage; no AI execution during planning.
- API06.3: POST /verification-runs validates plan and expected draft version, atomic checkpoint/freeze/durable admission.
- API06.4: GET /verification-runs and /verification-runs/{id}; POST /verification-runs/{id}/cancel, /retry; GET /verification-runs/{id}/check-results.
- API06.5: Partial valid evidence survives execution failure; detected finding is not failure of run; avoid blind retry of uncertain AI call/usage.
- API06.6: GET /documents/{id}/findings and GET /findings/{id}; distinguish validity current/stale/retired from human disposition.
- API06.7: GET/POST /findings/{id}/decisions; explicit confirm/resolve/dismiss/accept_as_is/reopen; no bulk finding decisions.
- API06.8: Keep historical decisions; human resolution and automated pass separate, no invented verification evidence.
- API06.9: GET /documents/{id}/quality with opaque quality_context_version independent of draft; advance only decision-relevant changes.
- API06.10: Coverage distinguishes assessed applicable, passed/findings, stale, unassessed, not applicable, execution failed; unavailable AI separate, no unsupported accuracy score.
- API06.11: GET /documents/{id}/review and GET/POST /documents/{id}/review-records; explicit revision-bound start/complete/reopen.
- API06.12: GET /documents/{id}/approval-context; hard blockers vs soft warnings; no checkpoint on read.
- API06.13: POST /documents/{id}/approvals validates exact draft/base revision/quality context and acknowledged warning codes; atomic checkpoint, immutable approval snapshot.
- API06.14: GET /documents/{id}/approvals; GET /approvals/{id}; POST /approvals/{id}/withdraw; derived not_approved/current/stale/withdrawn, no auto revive.
- API06.15: Approval personal quality confirmation; explicit ack if verification active; newly material/high findings make approval stale. No AI approval.
- API06.16: POST /verification-batches, GET /verification-batches/{id}, POST /verification-batches/{id}/cancel; independent jobs, explicit AI level, no bulk review/approval/resolve.

## Consequences and verification

VRT01–VRT34 (34): profile/entitlement, plan/freeze, partial evidence, decisions, quality coverage, review/approval and independent batch. See the formal design acceptance traceability and release gates. No execution results claimed. Cross-cutting identity, conditional mutation, durable admission, authorization and compatibility requirements apply. Exact schemas and implementation are subject to subsequent approved scope; Phase 6 security/reliability and benchmark-dependent inputs remain open.

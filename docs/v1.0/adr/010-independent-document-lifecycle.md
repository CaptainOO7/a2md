# ADR-010 — Document lifecycle and independent state dimensions

- **Status:** Accepted (owner decision DM03)
- **Decision date:** 2026-12-31
- **Baseline:** [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md), [Phase 1](../requirements-and-architectural-principles.md), [Phase 2](../deployment-workload-and-operational-requirements.md)

## Context and alternatives

A single status cannot describe an approved revision during reconversion or a completed delivery awaiting cleanup. Independent dimensions preserve valid work.

## Decision

- DM03.1–DM03.3: Lifecycle, conversion, review, verification, approval, delivery and cleanup are independently represented; user-facing readiness is derived from authoritative records, not an overloaded linear workflow status.
- DM03.4–DM03.5: ACTIVE and ARCHIVED permit preparation; Archive is exempt from inactivity expiration but counts toward quotas. TRASHED is read-only until restored. DELIVERED means confirmed terminal preparation, independently of cleanup. DELETED is a terminal logical outcome and need not preserve the entire entity.
- DM03.6–DM03.10: Preserve historical decisions with current applicability separately derived; notifications are not lifecycle states; delivery success and cleanup success are independent; handover terminates preparation; adopt LI-01–LI-10. W04: 30 days inactivity, warn, 7-day grace, 30 days Trash, final warning 7 days before purge; restore renews activity. Recheck eligibility and protect in-flight/uncertain operations.

## Consequences and verification

The following LI invariants are binding. Validate them with the cross-entity acceptance baseline before production.

| ID | Invariant |
|---|---|
| LI-01 | Keep conversion, review, verification, approval, delivery and lifecycle independent. |
| LI-02 | Editing cannot silently preserve approval for changed content. |
| LI-03 | Failed/cancelled reconversion cannot destroy an existing usable result. |
| LI-04 | Archive/Trash do not advance revision. |
| LI-05 | Trash restore renews inactivity window. |
| LI-06 | Protect in-flight operations and uncertain handovers from unsafe deletion. |
| LI-07 | Delivery success independent of local cleanup. |
| LI-08 | Confirmed WS handover terminates preparation. |
| LI-09 | Local deletion never deletes published WS assets. |
| LI-10 | Soft quality gate; approval not mandatory. |

 
Further details and remaining evidence gates are recorded in the [Phase 3 requirements](../core-domain-model-and-consistency-requirements.md). Approval does not authorize implementation.

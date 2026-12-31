# ADR-014 — Review and approval

- **Status:** Accepted (owner decision DM07)
- **Decision date:** 2026-12-31
- **Baseline:** [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md), [Phase 1](../requirements-and-architectural-principles.md), [Phase 2](../deployment-workload-and-operational-requirements.md)

## Context and alternatives

Implicit review and strict proof-based gates misrepresent quality; unrestricted approval hides concerns. Informed personal approval and explicit soft gate fit individual workflow.

## Decision

- DM07.1–DM07.3: Independent review, verification and personal approval. Review NOT_STARTED/IN_PROGRESS/COMPLETED with derived STALE; explicit revision-bound completion at document level, optional navigation progress, never infer completion from viewing. 
- DM07.4–DM07.6: Immutable approval references exact committed revision, owner, time and applicable quality-context snapshot. Validate ownership, lifecycle, durable current content and revision; review/check completeness and unresolved findings are warnings, not mandatory approval blockers. Explicit acknowledgment for material concerns. Findings remain unresolved unless separately decided.
- DM07.7: Content/asset changes, adoption/restore, new material quality evidence (at least new/reactivated unresolved high severity) or explicit withdrawal make approval noncurrent; preserve history. Metadata-only changes don't invalidate. Renew confirmation rather than retroactively edit.
- DM07.8: Soft delivery gate: unapproved/stale approval requires explicit quality acknowledgment; never creates approval implicitly. Technical, authorization, lifecycle and conflicting-operation blockers remain hard.
- DM07.9: Individual review/approval; batch verification, status, navigation and delivery supported. No compulsory page-by-page review, bulk approval or finding resolution.
- DM07.10–DM07.12: Review records, approval, withdrawal, decision and quality-context snapshot, delivery acknowledgment; minimal audit metadata after cleanup. Validate expected draft/revision and quality context at action time; immutable delivery payload. Adopt AI-01–AI-16 (Approval Invariants).

## Consequences and verification

The following AI invariants are binding. Validate them with the cross-entity acceptance baseline before production.

| ID | Invariant |
|---|---|
| AI-01 | Review, verification and approval independent. |
| AI-02 | Viewing/editing does not automatically establish review completion. |
| AI-03 | Explicit revision-bound review completion. |
| AI-04 | Approval explicit by document owner. |
| AI-05 | Approval references immutable committed revision. |
| AI-06 | Historical approval records immutable. |
| AI-07 | Effective content or referenced asset changes invalidate applicability. |
| AI-08 | New material quality findings require reconfirmation. |
| AI-09 | Approval does not automatically resolve findings. |
| AI-10 | System/AI cannot automatically create personal approval. |
| AI-11 | Withdrawal preserves history. |
| AI-12 | Unapproved delivery requires explicit acknowledgment. |
| AI-13 | Acknowledgment does not create approval. |
| AI-14 | Batch operation cannot implicitly create document-specific confirmation. |
| AI-15 | Approval/delivery protected against stale content and quality context. |
| AI-16 | Review/approval audit follows isolation and retention. |

 
Further details and remaining evidence gates are recorded in the [Phase 3 requirements](../core-domain-model-and-consistency-requirements.md). Approval does not authorize implementation.

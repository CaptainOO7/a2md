# ADR-016 — Cross-entity consistency and invariants

- **Status:** Accepted (owner decision DM09)
- **Decision date:** 2026-12-31
- **Baseline:** [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md), [Phase 1](../requirements-and-architectural-principles.md), [Phase 2](../deployment-workload-and-operational-requirements.md)

## Context and alternatives

A huge aggregate is expensive; uncoordinated entities weaken invariants. Bounded consistency groups and staged recoverable side effects avoid distributed transaction assumptions. Strong guarantees only where required; derived projections rebuildable.

## Decision

- DM09.1–DM09.3: Document-centered model with bounded consistency groups, not one enormous aggregate. One authority per fact: enterprise identity, a2md preparation/acceptance/history, MinerU remote execution, WS downstream content/ACL. 
- DM09.4–DM09.5: Strong consistency for ownership, draft versions, revision references, admission, approval, frozen payload, local receipt/terminal state, deletion eligibility. Eventual for remote status, derived summaries, notifications and recoverable physical deletion. Atomic logical publication; stage and validate binaries before metadata acceptance. Preserve durable intent with admission and completion; receipt/terminal state/history or durable history-creation intent consistent.
- DM09.6: Server-enforced compatibility. Existing draft editable during candidate reconversion; verification can run on immutable input during editing, reconcile on completion. Approval during verification only with acknowledgment; conflicting conversion/verification complete or safely cancel/detach before delivery. In-flight delivery freezes content/lifecycle changes; cleanup blocks preparation. Trash/delete revalidate active dependencies. No concurrent competing logical conversion or delivery for same document.
- DM09.7–DM09.9: Optimistic draft versions, atomic admission, durable execution ownership/generation or equivalent stale-result protection. Explicit immutable artifact references; garbage collection checks eligibility and references, reconciles missing/orphan/staged artifacts. Durable acknowledged work, bounded retries, recovery, idempotent logical outcomes; no broker selected.
- DM09.10: Authoritative records, centralized derived readiness/applicability and UI presentation separate. Revalidate action capabilities on server.
- DM09.11: W04 staged retention; logical deletion before recoverable physical cleanup; minimal deletion markers persist sufficiently to prevent backup resurrection. Local disposal never deletes WS content.
- DM09.12: W07 independent backup, 4-hour disaster RPO/RTO, 14-day retention. Controlled restore validates metadata/artifacts, reconciles MinerU/WS and deletion/handover effects, reconstructs indexes and resumes unsafe operations only after relevant reconciliation. External changes after backup may require independent correlation evidence or manual intervention.
- DM09.13: Explicit business events/causal relationships, durable asynchronous consequences, no commitment to event sourcing, CQRS, Kafka or microservices.
- DM09.14–DM09.15: Adopt XI-01–XI-20 and XT-01–XT-20 (not executed tests).

## Consequences and verification

The following XI invariants are binding. Validate them with the cross-entity acceptance baseline before production.

| ID | Invariant |
|---|---|
| XI-01 | Every owned entity and reference stays within authorized ownership boundary. |
| XI-02 | Identical cross-user content never discloses activity/history. |
| XI-03 | One authoritative owner per business fact. |
| XI-04 | WS authoritative after confirmed handover. |
| XI-05 | Acknowledged editable content cannot silently be lost/overwritten. |
| XI-06 | Immutable originals/results/revisions not modified in place. |
| XI-07 | Quality/mapping evidence cannot apply to incompatible content. |
| XI-08 | Replacement preserves required checkpoints and provenance. |
| XI-09 | Conflicting operations cannot be admitted or committed concurrently. |
| XI-10 | Acknowledged background work durably discoverable. |
| XI-11 | Stale/superseded execution cannot publish authoritative outcomes. |
| XI-12 | Ambiguous external effects reconciled before unsafe repetition. |
| XI-13 | Delivery fixed immutable package and authorized destination. |
| XI-14 | Confirmed handover requires durable evidence of complete selected package. |
| XI-15 | Success terminates preparation. |
| XI-16 | Cleanup/deletion cannot remove content required by valid reference or eligible operation. |
| XI-17 | Cleanup failure cannot invalidate confirmed delivery. |
| XI-18 | Local deletion cannot implicitly delete downstream WS knowledge. |
| XI-19 | Restore reconciles external handover/deletion before unsafe processing. |
| XI-20 | Derived summaries/caches/indexes reconstructable. |

| ID | Scenario | Expected result |
|---|---|---|
| XT-01 | Two employees import identical files | Isolated preparation/history |
| XT-02 | Same employee reimports unfinished source | Recognize existing preparation |
| XT-03 | Two tabs edit same draft | Reject stale overwrite; preserve unsaved content |
| XT-04 | Restart after conversion submission | Recover durable job |
| XT-05 | MinerU returns after cancellation | Cancelled output not adopted |
| XT-06 | Reconversion completes after edits | Candidate does not overwrite edited draft |
| XT-07 | Verification completes after draft change | Only compatible evidence retained |
| XT-08 | Approved Markdown modified | Historical approval preserved; stale applicability |
| XT-09 | New high severity issue | Reconfirmation required |
| XT-10 | Concurrent delivery requests | One eligible active delivery |
| XT-11 | Network fails after WS creation | Reconcile before retry |
| XT-12 | Remote success before local receipt | Recover receipt without uncontrolled duplicate |
| XT-13 | Cleanup failure | Success remains; retry cleanup only |
| XT-14 | Retention races with restore | Revalidate and protect restored document |
| XT-15 | Asset referenced by retained revisions | Preserve required asset |
| XT-16 | Backup predates WS handover | Reconcile before replay |
| XT-17 | Backup contains deleted content | Apply deletion records; resolve uncertainty before exposure |
| XT-18 | Reimport after cleanup | Return previous WS link |
| XT-19 | Employee loses WS permission | Respect current authorization |
| XT-20 | Library index lost | Rebuild from authoritative state |
 
Further details and remaining evidence gates are recorded in the [Phase 3 requirements](../core-domain-model-and-consistency-requirements.md). Approval does not authorize implementation.

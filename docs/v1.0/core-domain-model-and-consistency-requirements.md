# a2md V1.0 — Core Domain Model and Consistency Requirements

**Status:** Accepted (owner approved DM01–DM09); Phase 3 complete.  
**Date:** 2026-12-31  
**Scope:** Conceptual domain requirements only; not a database schema, technology selection, implementation authorization or test result.

Baseline: [Phase 1](requirements-and-architectural-principles.md), [Phase 2](deployment-workload-and-operational-requirements.md). Preserve the immutable V0.9.0 prototype and UI semantics unless approved requirements justify change. R04 and R05 are now architecturally specified, not implemented. This is a sanitized public document; deployment addresses, credentials, real user information and confidential benchmark results are excluded. Later approved DM08.3 clarifies D04/FR-13: default original attachment, explicit Markdown-only handover permitted, all required assets always delivered; complete handover means complete selected package, followed by local cleanup in either case.

## 1. Conceptual relationships

```mermaid
flowchart TD
 U[Employee] --> S[User-scoped source identity]
 S --> D[Managed document]
 D --> O[Immutable original]
 D --> W[Working draft]
 D --> J[Conversion job]
 J --> A[Conversion attempt]
 A --> C[Conversion result]
 C --> AS[Extracted assets]
 D --> R[Markdown revision]
 C -. provenance .-> R
 R --> B[Block versions]
 B --> M[Source mapping]
 O -. source regions .-> M
 R --> V[Verification run]
 V --> K[Check results]
 K --> F[Findings]
 F --> FD[Finding decisions]
 R --> RR[Review record]
 R --> AP[Approval record]
 D --> DJ[Delivery job]
 DJ --> DP[Delivery payload]
 R --> DP
 DJ --> DA[Delivery attempts]
 DJ --> DR[Delivery receipt]
 DR --> CL[Cleanup job]
 DR --> H[Source processing history]
 S --> H
 H -. reference .-> WS[WS note]
```

Batches group jobs, not documents. Entity ownership relationships are not necessarily persistence transactions. Source history outlives preparation; external service and user identities are not authoritative local copies of remote mutable state.

## 2. Decision register and requirements

### DM01 — Document identity and ownership

ADR: [008](adr/008-document-identity-and-ownership.md).

- DM01.1–DM01.6: Separate immutable user-scoped source identity (content fingerprint) from stable managed document identity. Same-user reimport of an unfinished source offers resume; successful historical deliveries offer WS links and explicit reprocessing. Explicit reprocessing after delivery creates a new managed document linked to the same source identity. Reconversion while preparing creates a new conversion job/attempt under the existing document, without overwriting edits. Changed bytes define a new source regardless of filename; same bytes with renamed filename remain the same source. All lookups, history, artifacts and operations are strictly owner-scoped; another employee's identical upload is irrelevant and undisclosed.

### DM02 — Original documents and source artifacts

ADR: [009](adr/009-source-artifacts-and-conversion-results.md).

- DM02.1–DM02.8: Originals are immutable durable binary evidence; the exact original PPT/PPTX is retained even when a PDF representation is generated. Each accepted conversion produces a separately identifiable immutable result with extracted assets and mapping associated with that result; preserve engine/version/settings where exposed. Re-conversion produces a candidate; only explicit adoption changes working content. Preview caches are regenerable. Track references and ownership before cleanup. Deliver the selected Markdown and every required referenced asset, and the original attachment according to DM08.3 (default on, explicit Markdown-only allowed).

### DM03 — Document lifecycle and independent state dimensions

ADR: [010](adr/010-independent-document-lifecycle.md).

- DM03.1–DM03.3: Lifecycle, conversion, review, verification, approval, delivery and cleanup are independently represented; user-facing readiness is derived from authoritative records, not an overloaded linear workflow status.
- DM03.4–DM03.5: ACTIVE and ARCHIVED permit preparation; Archive is exempt from inactivity expiration but counts toward quotas. TRASHED is read-only until restored. DELIVERED means confirmed terminal preparation, independently of cleanup. DELETED is a terminal logical outcome and need not preserve the entire entity.
- DM03.6–DM03.10: Preserve historical decisions with current applicability separately derived; notifications are not lifecycle states; delivery success and cleanup success are independent; handover terminates preparation; adopt LI-01–LI-10. W04: 30 days inactivity, warn, 7-day grace, 30 days Trash, final warning 7 days before purge; restore renews activity. Recheck eligibility and protect in-flight/uncertain operations.

### DM04 — Conversion jobs, attempts and batches

ADR: [011](adr/011-durable-conversion-execution.md).

- DM04.1–DM04.2: Separate Document, logical Conversion Job, execution Attempt, immutable Result, and coordination Batch. Retry creates another attempt with frozen source/settings; reconvert or change settings creates another job; delivered-source reprocessing creates another document.
- DM04.3: Job states QUEUED, RUNNING, CANCELLATION_REQUESTED, RECONCILING, SUCCEEDED, FAILED, CANCELLED. Retry from failed/cancelled requeues; separate attempt history. Success requires retrieved, validated and durable artifacts, not merely MinerU success.
- DM04.4: Persist intent before remote submission; unique attempt identity, remote task ID where available, reconcile ambiguity before resubmitting, reject competing/stale results, resume after restart.
- DM04.5: Default one running conversion per user, FIFO and fair global scheduler; configurable global capacity after shared-service benchmark; unresolved remote executions conservatively count toward capacity; no simultaneous active conversion jobs for same document.
- DM04.6: Batch membership immutable after submission; independent validation and jobs; derived progress, continue after failure, bulk cancel/retry unfinished/failed jobs as appropriate.
- DM04.7: Distinguish logical cancellation (no publication/adoption) from physically confirmed termination; track remote work if cancellation unsupported. Preserve previous usable result; resolve races deterministically.
- DM04.8–DM04.10: Classify invalid/unsupported input, temporary failures, overload, ambiguous execution, result validation and unknown errors; bounded backoff for recoverable failures, reconcile ambiguous execution, manual intervention if required. Adopt CI-01–CI-12. Timeouts, retry limits, progress, remote cancellation/idempotency and capacity depend on evidence.

### DM05 — Markdown revisions and history (R04)

ADR: [012](adr/012-markdown-revisions-and-history.md).

- DM05.1–DM05.2: One mutable durable working draft, immutable conversion outputs and immutable committed revisions. Full Markdown snapshots (not deltas); referenced immutable assets are not duplicated per revision.
- DM05.3: Continuous autosave; meaningful checkpoints at initial adoption, explicit saves, editing session boundaries, reconversion adoption, restore, verification, approval and delivery when content changed. Avoid duplicate checkpoints when effective content and provenance are equivalent. Thresholds deferred.
- DM05.4: Linear append-only history; restore an older revision as a new revision, retaining previous history; reconversion candidates not branches.
- DM05.5: P0 deterministic line/inline and bounded Markdown-structural comparisons (headings, paragraphs, lists, tables/cells, images, code, math; text fallback). Compare arbitrary revisions, draft, original output or new candidate; AI semantic explanation optional future.
- DM05.6: Revision identity, document, sequential number, parent, content/hash, origin, conversion/restore provenance, timestamp, actor, optional description, immutable asset references. Integrity covers assets/provenance.
- DM05.7: Preserve acknowledged uncommitted edits in checkpoint before restore/replacement; full adoption and manual editing; no automated three-way merge or patch application required.
- DM05.8: Verification/approval/delivery use committed inputs; changed working draft immediately makes approval noncurrent; historical approval preserved; restoration does not reinstate approval; selective verification reevaluation.
- DM05.9: Full history during active/archive/Trash and pending cleanup; remove content after safe handover/purge, no individual revision deletion in V1.0; W07 backup expiry.
- DM05.10–DM05.11: Optimistic concurrency with separate draft version, reject stale writes and preserve unsaved client content for comparison/recovery. Adopt RI-01–RI-14.

### DM06 — Source mapping and granular verification (R05)

ADR: [013](adr/013-source-mapping-and-verification.md).

- DM06.1: Verify conversion completeness, fidelity, structure, readability, assets and traceability, not domain/scientific truth or business authorization.
- DM06.2: Address immutable original, page/slide, derived representation, region ID/type, bounding box and coordinate transform metadata where available; normalize coordinates when applicable.
- DM06.3: Stable logical block identities with revision-specific positions/content/hash; conservative lineage or new identity for uncertain split/merge/rewrite.
- DM06.4: Many-to-many source-region/block mapping, provenance (engine, deterministic, heuristic, user-confirmed) distinct from validity (valid, needs reinspection, unmapped, not applicable). Mapping is not proof of correctness.
- DM06.5: Document/page/block/table checks mandatory within supported evidence; cell/span finer-grained when reliable, fall back to block. Cross-block checks bounded.
- DM06.6: Separate verification run, check definition/result, finding and decision; record passed, failed, unassessed coverage and evidence, not just findings.
- DM06.7: Severity high/medium/low/informational; immutable decision history (unreviewed, resolved, false positive, accepted as-is) distinct from current applicability.
- DM06.8–DM06.10: Dependency-aware invalidation; check scope and fingerprint covers relevant content, source mapping, assets and check definition. Immediately invalidate changed draft dependencies; carry forward only proven-equivalent evidence. Preserve unaffected blocks; reconcile moves/splits/merges/deletions conservatively, fallback to larger scope or full document when uncertain; missing deleted source material can generate new completeness findings. New conversion uses new provenance.
- DM06.11: P0 deterministic/manual verification; P1 optional text AI; P2 optional authorized multimodal AI. Same internal endpoint, individual credential privileges. Label AI evidence; no automatic approval, credential escalation or external content transfer. Distinguish independent source evidence from converter-derived text.
- DM06.12–DM06.13: Report measurable mapping/assessment coverage, findings and stale/unassessed evidence, not unvalidated accuracy percentages; preserve accepted inspector interactions. Adopt VI-01–VI-16. MinerU metadata capabilities remain unverified.

### DM07 — Review and approval

ADR: [014](adr/014-review-and-personal-approval.md).

- DM07.1–DM07.3: Independent review, verification and personal approval. Review NOT_STARTED/IN_PROGRESS/COMPLETED with derived STALE; explicit revision-bound completion at document level, optional navigation progress, never infer completion from viewing. 
- DM07.4–DM07.6: Immutable approval references exact committed revision, owner, time and applicable quality-context snapshot. Validate ownership, lifecycle, durable current content and revision; review/check completeness and unresolved findings are warnings, not mandatory approval blockers. Explicit acknowledgment for material concerns. Findings remain unresolved unless separately decided.
- DM07.7: Content/asset changes, adoption/restore, new material quality evidence (at least new/reactivated unresolved high severity) or explicit withdrawal make approval noncurrent; preserve history. Metadata-only changes don't invalidate. Renew confirmation rather than retroactively edit.
- DM07.8: Soft delivery gate: unapproved/stale approval requires explicit quality acknowledgment; never creates approval implicitly. Technical, authorization, lifecycle and conflicting-operation blockers remain hard.
- DM07.9: Individual review/approval; batch verification, status, navigation and delivery supported. No compulsory page-by-page review, bulk approval or finding resolution.
- DM07.10–DM07.12: Review records, approval, withdrawal, decision and quality-context snapshot, delivery acknowledgment; minimal audit metadata after cleanup. Validate expected draft/revision and quality context at action time; immutable delivery payload. Adopt AI-01–AI-16 (Approval Invariants).

### DM08 — WS delivery, cleanup and history

ADR: [015](adr/015-ws-handover-and-cleanup.md).

- DM08.1–DM08.2: Distinct delivery job/payload/attempt/receipt, cleanup job and source processing history. One WS platform, multiple authorized logical destinations, discovered via WS APIs; recheck permissions at execution.
- DM08.3–DM08.4: Freeze revision, title, destination, asset manifest, integrity, user, conflict policy and quality acknowledgment. Original attachment enabled by default, explicit Markdown-only allowed; required referenced assets always delivered. Upload via WS APIs only, transform references to durable WS-native assets without changing substantive content. Disclose unsupported transformations. Verification/revisions internal, not published by default.
- DM08.5: Distinguish source duplicates, name conflicts and retries. Rename, unique suffix, alternate destination or cancel; no ordinary overwrite, merge or reverse sync. Same-job recovery update only with established identity and concurrent modification protection.
- DM08.6–DM08.7: Durable phases QUEUED, PREPARING, UPLOADING, PUBLISHING, CONFIRMING, RECONCILING, SUCCEEDED, FAILED, CANCELLED (safe abandonment). Persist intent, stable idempotency identity, remote asset IDs and progress; reconcile uncertain publication before retry; manual intervention if unsafe; never delete published note to cancel. Track staging objects.
- DM08.8–DM08.10: Confirm complete selected package (note, destination, required assets, original if selected, integrity/access as supported), persist receipt, terminate preparation. Freeze conflicting mutations in flight. Independent automatic cleanup after durable receipt and history, no active dependency or uncertainty, reference-aware deletion. Cleanup failure is not delivery failure; never redeliver to clean up. Download alone not handover. Remove original even when explicitly omitted from selected delivery; user must understand that choice.
- DM08.11–DM08.13: User-scoped source ledger with fingerprint, filename/type/size, preparation identity, delivery time, WS ID/URL/destination, original attachment and approval summary. Multiple independent historical deliveries allowed; no retained document bodies. Same-user reimport shows active work or history and explicit reprocess; others invisible. On-demand WS link resolution, no continuous monitoring or recreation; history deletion local only.
- DM08.14–DM08.16: Independent delivery scheduling (default one per user, global capacity benchmark-dependent). Batch independently handles each job and excludes hard blockers; acknowledge exact unapproved payloads; no rollback of success. WS capability benchmark required. Adopt DI-01–DI-18.

### DM09 — Cross-entity consistency and invariants

ADR: [016](adr/016-cross-entity-consistency.md).

- DM09.1–DM09.3: Document-centered model with bounded consistency groups, not one enormous aggregate. One authority per fact: enterprise identity, a2md preparation/acceptance/history, MinerU remote execution, WS downstream content/ACL. 
- DM09.4–DM09.5: Strong consistency for ownership, draft versions, revision references, admission, approval, frozen payload, local receipt/terminal state, deletion eligibility. Eventual for remote status, derived summaries, notifications and recoverable physical deletion. Atomic logical publication; stage and validate binaries before metadata acceptance. Preserve durable intent with admission and completion; receipt/terminal state/history or durable history-creation intent consistent.
- DM09.6: Server-enforced compatibility. Existing draft editable during candidate reconversion; verification can run on immutable input during editing, reconcile on completion. Approval during verification only with acknowledgment; conflicting conversion/verification complete or safely cancel/detach before delivery. In-flight delivery freezes content/lifecycle changes; cleanup blocks preparation. Trash/delete revalidate active dependencies. No concurrent competing logical conversion or delivery for same document.
- DM09.7–DM09.9: Optimistic draft versions, atomic admission, durable execution ownership/generation or equivalent stale-result protection. Explicit immutable artifact references; garbage collection checks eligibility and references, reconciles missing/orphan/staged artifacts. Durable acknowledged work, bounded retries, recovery, idempotent logical outcomes; no broker selected.
- DM09.10: Authoritative records, centralized derived readiness/applicability and UI presentation separate. Revalidate action capabilities on server.
- DM09.11: W04 staged retention; logical deletion before recoverable physical cleanup; minimal deletion markers persist sufficiently to prevent backup resurrection. Local disposal never deletes WS content.
- DM09.12: W07 independent backup, 4-hour disaster RPO/RTO, 14-day retention. Controlled restore validates metadata/artifacts, reconciles MinerU/WS and deletion/handover effects, reconstructs indexes and resumes unsafe operations only after relevant reconciliation. External changes after backup may require independent correlation evidence or manual intervention.
- DM09.13: Explicit business events/causal relationships, durable asynchronous consequences, no commitment to event sourcing, CQRS, Kafka or microservices.
- DM09.14–DM09.15: Adopt XI-01–XI-20 and XT-01–XT-20 (not executed tests).

## 3. Authority and operation compatibility

| Business fact | Authority |
|---|---|
| Employee identity | Enterprise identity service; a2md trusted internal reference |
| Original, draft, revisions, conversion results, mapping, findings and human decisions | A2md while preparing |
| Actual remote conversion execution | MinerU; a2md owns acceptance and local tracking |
| Destination permissions and published content | WS |
| Confirmed handover and user-scoped history | A2md durable receipt and ledger |

Same-document operation compatibility (A allowed, C conditional, B blocked). Preconditions always revalidated at execution; viewing content during cleanup depends on availability.

| Requested | Conversion active | Verification active | Delivery active | Cleanup active |
|---|---|---|---|---|
| View | A | A | A | C |
| Edit or checkpoint | C | A | B | B |
| Adopt conversion | B | C | B | B |
| Start conversion | B | C | B | B |
| Start verification | C | C | B | B |
| Approve | C | C | B | B |
| Start delivery | B | B | B | B |
| Archive/Trash | C | C | B | B |
| Permanent delete | B | B | B | B |

Conditional operations preserve immutable inputs and acknowledged edits, reconcile stale evidence, require informed acknowledgment where appropriate, and safely quiesce/protect active work before lifecycle changes. Conflicting jobs must complete or be safely cancelled/detached before delivery admission. Approval applicability is evaluated from both effective content and material evidence. Strong consistency for admission, publication and ownership; bounded eventual consistency for previews, progress, batch/library projections, notifications and physical cleanup.

## 4. Detailed invariant register

### LI — Lifecycle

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

### CI — Conversion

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

### RI — Revision

| ID | Invariant |
|---|---|
| RI-01 | At most one authoritative working draft per document. |
| RI-02 | Committed revisions immutable. |
| RI-03 | Linear append-only history during preparation. |
| RI-04 | Conversion results distinct from revisions. |
| RI-05 | Equivalent effective content and provenance do not require duplicate checkpoints. |
| RI-06 | Restore creates new revision. |
| RI-07 | Preserve acknowledged edits before content replacement. |
| RI-08 | Approval references exact committed revision. |
| RI-09 | Modified draft cannot automatically inherit approval. |
| RI-10 | Referenced assets remain available for retained revisions. |
| RI-11 | Stale writes cannot silently overwrite newer acknowledged content. |
| RI-12 | Delivery uses immutable committed revision. |
| RI-13 | Remove revision content after confirmed handover/safe cleanup or permanent deletion. |
| RI-14 | Drafts, revisions and assets strictly owner isolated. |

### VI — Verification

| ID | Invariant |
|---|---|
| VI-01 | Source regions refer to immutable original and identifiable representation. |
| VI-02 | Block identity independent of physical position. |
| VI-03 | Mapping supports many-to-many. |
| VI-04 | Explicit mapping provenance and validity. |
| VI-05 | Valid mapping does not imply verified content. |
| VI-06 | Verification references immutable inputs and identifiable evidence. |
| VI-07 | Passed, failed and unassessed checks distinguishable. |
| VI-08 | Human decisions historically preserved. |
| VI-09 | Modification invalidates affected dependencies, not necessarily whole document. |
| VI-10 | Carry evidence forward only if relevant dependencies valid. |
| VI-11 | Uncertain mapping/reconciliation triggers conservative invalidation. |
| VI-12 | AI findings distinguishable from deterministic findings. |
| VI-13 | AI cannot automatically approve. |
| VI-14 | No accuracy claim beyond evidence. |
| VI-15 | Mappings/findings/evidence/decisions isolated by ownership. |
| VI-16 | Content-bearing verification follows retention and cleanup. |

### AI — Approval (not artificial intelligence)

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

### DI — Delivery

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

### XI — Cross-entity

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

## 5. Initial acceptance baseline

All scenarios below are requirements for later integration/fault-injection testing, not executed test results.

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

## 6. Open gates and traceability

- FR-01/02/11/12/15 and AP-01/08/11: DM01–DM03 (identity, evidence, lifecycle).
- FR-03/04 and AP-05/06/07: DM04 (conversion).
- FR-05/08 and AP-03/05: DM05 (R04).
- FR-06/07/09/18/20 and AP-03/04/08: DM06 (R05).
- FR-10 and AP-03/04: DM07 (personal review and approval).
- FR-13/14/15/17 and AP-02/06/07: DM08 (handover; direct download is not handover).
- FR-16 and AP-08/09/10/12: DM09 (consistency, operation and recovery); all cross-cutting requirements remain in effect.

Pending evidence: [MinerU benchmark](mineru-service-capability-and-performance-benchmark.md) and [WS benchmark](ws-service-capability-and-integration-benchmark.md); no results incorporated. Verify actual input/output support, mapping granularity, service error and idempotency capabilities, WS attachment/reference fidelity and authorization. Production CPU/RAM/storage, quotas, global concurrency, backoff/timeouts and checkpoint thresholds remain open. Independent backup storage and restoration exercise are production prerequisites. Detailed identity/credential handling, migrations, authorization, security, API contracts, measurement and deployment are later decisions. No framework, database, queue, storage or deployment technology is selected.

Next: Phase 4 — System Architecture and Technology Selection, starting with A01 architectural style. Owner approval required before implementing.

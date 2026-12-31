# a2md V1.0 — Product Requirements, System Boundaries and Architectural Principles

**Version:** 1.0 requirements baseline (revision 3)  
**Decision date:** 2026-12-31  
**Status:** D01–D07, W01–W07 and DM01–DM09 owner-approved; Phase 3 refines the baseline.  
**Scope:** Requirements and architectural principles only; not an implementation authorization.

## 1. Baseline and purpose

V0.x established the accepted interaction model. The immutable prototype release is `v0.9.0-ui-prototype` at `97f8692373cb1e001d10f4d57698067f5354fa81`; the V0.x closure commit is `22f29a0d5dfa73d6b856cc9824285fd93ea931d8`.

The documented acceptance baseline is 9.7/10 subjective UI/UX, 69/69 deterministic tests, 40/40 Chrome/Edge browser suite checks, 25/25 matched screenshot pairs, 18/18 unchanged frontend assets relative to V0.8.0, and no blocking application defects. This documentation change does not independently rerun those tests. Windows-specific tests remain pending; Safari, Firefox and actual screen-reader testing are deferred.

Preserve the accepted V0.9.0 interface and interaction semantics unless a functional requirement justifies change. The release tag, pinned GitHub Pages demonstration and one-way GitHub-to-Gitee distribution must remain unaffected. GitHub is the authoritative development repository.

Phase 2 companion: [Deployment, Workload and Operational Requirements](deployment-workload-and-operational-requirements.md). Phase 3 companion: [Core Domain Model and Consistency Requirements](core-domain-model-and-consistency-requirements.md). DM08.3 clarifies the earlier mandatory-original language: include the original by default, allow explicit Markdown-only delivery, always include required referenced assets. Successful selected-package handover remains terminal, including local source cleanup.

Existing design references: [import and conversion](../import-conversion-design.md), [review and verification](../review-verification-design.md), [cloud delivery](../cloud-synchronization-design.md), [document library](../document-library-design.md), [settings](../settings-application-management-design.md), [deferred requirements R04/R05](../ux-consolidation-backlog.md).

## 2. Product definition and boundary

A2md is a document-centric knowledge preparation workspace for enterprise users. It transforms original PDF, PowerPoint and image documents into structured, editable, traceable Markdown and hands prepared knowledge over to an enterprise documentation system (hereafter **WS**). Knowledge consumption, general-purpose collaborative document authoring, RAG and AI Q&A belong downstream.

The normal path is Import → Convert → Review → Verify → Approve → Deliver. Quick conversion and download remain available. Review, verification, approval and delivery are independent operations: approval is personal quality confirmation, not organizational authorization or a certificate of source accuracy. Explicit draft delivery remains possible through the inherited soft approval gate.

The managed object is the document, not the conversion job. Conversion attempts operate on a managed source. A2md owns working preparation records while work is active; WS owns the delivered asset and subsequent edits after handover.

## 3. Deployment and service boundaries

The target is a centrally administered, company-wide, browser-accessible deployment in an isolated intranet. Runtime services must not require public internet connectivity. Chrome and Edge are primary browsers. A2md is independently deployed from downstream and conversion services.

| Component | Responsibility |
|---|---|
| Enterprise identity service | Establish authenticated employee identity through an existing REST integration; no separate a2md login page or password accounts |
| a2md | Private workspaces, ingestion, working data, job coordination, review, verification, revisions, approval, delivery, history and administrative operation |
| Dedicated MinerU service | Real document conversion via REST; exact outputs and supported formats to verify |
| Internal AI endpoint | Optional text-only LLM and restricted multimodal/VLM capabilities using employee-specific API keys; same endpoint, different credential privileges |
| WS documentation service | Authoritative delivered document, attachment via WS-managed internal object storage, downstream editing/collaboration and privilege control |

This is a logical responsibility model, not a selected service decomposition or deployment stack. A2md accesses WS storage only through WS APIs, not direct object-store credentials.

## 4. User scenarios and authorization

Every authenticated employee has an independent, private workspace. There is no upstream document sharing, cross-user review, team workspace or real-time collaboration in V1.0. Employees share infrastructure and capacity, not document content or histories. A2md enforces authorization on backend operations and does not rely on client-side visibility.

Duplicate recognition is scoped to the current user and never reveals another user's uploads, processing, or delivery. No upstream collaboration or cross-user deduplication/reuse is required. Administrators monitor/configure operations without routine access to user document contents; exceptional access requires separate enterprise authorization. Employee departure and account recovery details remain open; retention is refined by W04.

## 5. Authoritative data and lifecycle

| Data class | During preparation | After confirmed handover |
|---|---|---|
| Original binary | Durable a2md-managed working storage; immutable evidence | WS attachment when selected (default); a2md working copy cleaned up |
| Markdown and revision history | Authoritative a2md working record | WS document; a2md working content and revision bodies cleaned up |
| Conversion artifacts, source mapping, verification and review working records | A2md, retained as needed for preparation | Eligible for automatic cleanup |
| Approval and delivery trace | Revision-bound preparation decisions and delivery snapshot | Minimal metadata and delivery outcome, not full content |
| Source fingerprint and link history | User-scoped | User-scoped, lightweight history retained |

Originals and working revisions survive browser closure and application restart until explicit permanent deletion, confirmed handover or eligible automatic expiration under the approved W04 amendment to ADR-004. The default inactivity window is 30 days, followed by a reminder and seven-day grace period, then 30 days in Trash with a final seven-day warning. Meaningful preparation activity or restoration renews the window; explicitly archived documents are exempt from automatic inactivity expiration but subject to storage quotas. In-flight conversion/delivery and uncertain handover protect working data from deletion. See [Phase 2 W04/W07](deployment-workload-and-operational-requirements.md) for the detailed policy and backup retention.

Delivery is one-way and is a **complete handover**, not an indefinite synchronized mirror:

1. Capture the exact selected Markdown revision and the original source reference. Apply the soft approval gate; unapproved delivery requires explicit acknowledgment.
2. Create the WS document, upload/associate required referenced assets and the original when selected through authorized WS APIs; explicit Markdown-only delivery is permitted.
3. Confirm the complete selected package and its associations, persist a lightweight durable delivery record including the destination document reference, and only then clean up preparation data.
4. On failure or ambiguous remote result, retain working data until reconciliation; retries must avoid duplicate remote creation and silent overwrites. Cleanup failure must be separately recoverable without triggering another delivery.

After delivery, WS edits do not update a2md; WS privilege rules govern navigation, editing and sharing. No automatic bidirectional sync. A successful delivery is terminal for that preparation attempt. Explicit reprocessing is permitted and must not silently overwrite an existing WS document. Downloading Markdown is not a handover and does not trigger cleanup.

Use content-based source identification (a cryptographic fingerprint such as SHA-256 was proposed; exact scheme belongs to storage design). Same-user identical content can resume an unfinished preparation or expose prior delivery references. Different content with the same filename is a different source. If the historical destination is unavailable or inaccessible, permit explicit reprocessing; do not expose another user's history. Preserve independent attempt/delivery records when the same user reprocesses.

History should retain only what is necessary: user identifier, source filename/type/size/fingerprint, import and conversion information, delivery status/time, WS document identifier/link and attachment reference where available. Do not retain full Markdown, binary data or revision bodies after confirmed handover. Exact metadata fields and audit details are detailed-design decisions; W04 establishes long-term user-controlled history retention and W07 establishes backup requirements.

## 6. Functional requirements and priorities

P0 = mandatory for V1.0 acceptance; P1 = desirable, not release-blocking; P2 = optional or later. Detailed contracts and measurable criteria require further approval.

| ID | Priority | Requirement |
|---|---|---|
| FR-01 | P0 | Existing enterprise identity integration, user-scoped authorization and private workspaces |
| FR-02 | P0 | Single/batch PDF, PPT/PPTX and image imports; durable originals; same-user duplicate detection |
| FR-03 | P0 | Real MinerU conversion, including explicit unsupported-format/failure handling |
| FR-04 | P0 | Durable asynchronous jobs, progress, cancel, retry, recovery and capacity-limited fair scheduling; preserve sequential batch behavior by default |
| FR-05 | P0 | Source preview, editable Markdown and rendered preview |
| FR-06 | P0 | Source-to-Markdown navigation and traceability where conversion evidence supports it; explicitly show unavailable mapping |
| FR-07 | P0 | Manual verification and bounded automated findings; record resolution, dismissal with reason, and reinspection; define supported checks using actual extraction evidence |
| FR-08 | P0 | R04: meaningful revision history, comparison and restoration as a new revision during preparation |
| FR-09 | P0 | R05: granular invalidation of affected verification findings; conservative reinspection when dependencies cannot reliably be established |
| FR-10 | P0 | Personal, revision-bound approval; editing makes prior approval non-current; explicit draft delivery remains permitted |
| FR-11 | P0 | Active document library, search, collections, tags and metadata |
| FR-12 | P0 | Archive, Trash, restore, reminders and automatic expiration under W04, plus explicit permanent deletion with lifecycle guards |
| FR-13 | P0 | WS-only real delivery integration; Markdown document, required assets and default original attachment (explicit Markdown-only permitted), permission and conflict handling |
| FR-14 | P0 | Reliable post-handover cleanup only after confirmed complete handover and durable delivery record; other eligible cleanup follows W04 |
| FR-15 | P0 | Lightweight user-scoped processing/delivery history, prior WS links, explicit reprocessing |
| FR-16 | P0 | Basic configuration, job monitoring, storage quotas, backup and recovery under W07 |
| FR-17 | P0 | Direct Markdown download without WS delivery |
| FR-18 | P1 | Text LLM-assisted verification where available; suggestions are not automatic approval |
| FR-19 | P1 | Enhanced conversion diagnostics, operational statistics and quality enhancements |
| FR-20 | P2 | Authorized multimodal verification if justified and easily integrated |
| FR-21 | P2 | External programmatic ingestion, additional delivery providers, advanced scheduling |

P0 verification is not a promise of comprehensive automated error detection. Establish a bounded evaluation corpus and evidence-supported checks during conversion/verification detailed design. If mapping or automated evidence is unavailable, manual review must remain usable and limitations visible.

Excluded from V1.0: upstream sharing, team workspaces, real-time collaborative editing, formal multi-stage approval, general-purpose authoring, RAG/Q&A, bidirectional synchronization, commercial SaaS billing, mandatory AI verification and public internet dependencies.

## 7. Architectural principles

| ID | Principle |
|---|---|
| AP-01 | Immutable original evidence during preparation; deletion only under approved lifecycle policies (D04/W04) |
| AP-02 | Explicit data ownership; WS becomes authoritative for delivered artifacts; no duplicate long-term knowledge repository |
| AP-03 | Bind review, verification, approvals and delivery to exact revisions; maintain sufficient history during preparation |
| AP-04 | Human authority; AI assists but cannot silently approve or resolve findings |
| AP-05 | Non-destructive reprocessing while active; preserve human edits unless explicitly replaced; restore by creating a new revision |
| AP-06 | Durable asynchronous execution, recoverability and explicit failure states; do not equate cancellation requested with cancellation confirmed |
| AP-07 | Replaceable, narrowly scoped conversion/delivery integrations; no unnecessary abstraction or engine deployment |
| AP-08 | Intranet-only runtime, strict user isolation, least privilege and explicit service data movement |
| AP-09 | Operational simplicity; justify complexity by requirements and measured workload |
| AP-10 | Preserve accepted UI semantics; document justified deviations |
| AP-11 | Keep conversion, review, approval, delivery and lifecycle as independent state dimensions |
| AP-12 | Incremental independently verifiable milestones; architecture before implementation |

## 8. Quality attributes and acceptance

| Attribute | Required behavior / verification direction |
|---|---|
| Data durability | Acknowledged imports, saved revisions and job records survive restarts |
| Recovery | Interrupted conversion/delivery can be reconciled or retried without losing originals or edits, duplicating delivery, or cleaning up early |
| Quality | Evaluate text, reading order, structure, tables and formulas independently; avoid claiming perfect extraction |
| Traceability | While active, approval and delivery reference exact revisions; after handover lightweight metadata identifies source and destination, without retaining document bodies |
| Security/privacy | Enforce user isolation and service authorization; no credential escalation; no raw document content or credentials in routine logs |
| Portability | Export prepared Markdown independently of WS; keep source and working data recoverable under approved policy |
| Performance | Workspace remains responsive during processing; shared conversion capacity is bounded and fairly scheduled |
| Observability | Surface stages, failures, retries and cleanup outcomes without exposing user content |
| Compatibility | Chrome/Edge primary; Windows verification pending; other browsers and actual assistive technology evaluation deferred until later readiness |

End-to-end acceptance scenarios:

- **S01 Quick conversion:** import, convert and download without requiring approval or WS delivery.
- **S02 Quality-controlled preparation:** inspect source, correct Markdown, resolve findings, compare/restore revisions, verify affected findings and approve the current revision.
- **S03 Complete handover:** deliver the selected revision, required assets and source attachment when selected to WS; verify the complete selected package and record the link before cleanup. Test default attachment and explicit Markdown-only variants.
- **S04 Duplicate detection:** same-user reimport identifies prior work; identical content from another user discloses nothing; explicit reprocessing remains available.
- **S05 Failure and recovery:** restart during conversion/delivery; recover without losing working data, duplicating completed remote writes or treating incomplete handover as done.
- **Cross-cutting checks:** backend isolation, service access privilege preservation, draft-delivery acknowledgment, no separate login page, and UI continuity.

Phase 2 establishes interactive targets, 5/10/20 active user load scenarios, 99.5% availability objective and 4-hour disaster RPO/RTO. Conversion capacity, production resources, numerical quotas and quality thresholds remain pending measured evidence. See the [Phase 2 companion](deployment-workload-and-operational-requirements.md).

## 9. Decision register (approved)

| Decision | ADR |
|---|---|
| D01 — Product positioning | [ADR-001](adr/001-product-positioning.md) |
| D02 — Target deployment | [ADR-002](adr/002-target-deployment.md) |
| D03 — User and collaboration model | [ADR-003](adr/003-user-and-collaboration-model.md) |
| D04 — Authoritative document storage | [ADR-004](adr/004-authoritative-document-storage.md) |
| D05 — Processing topology | [ADR-005](adr/005-processing-topology.md) |
| D06 — Privacy, connectivity and identity | [ADR-006](adr/006-privacy-connectivity-and-identity.md) |
| D07 — V1.0 functional scope | [ADR-007](adr/007-functional-scope.md) |

## 10. Open questions / subsequent design gates

- Production capacity, actual workload distributions, conversion concurrency, quotas and benchmark validation; W01–W07 policies and preliminary workload targets are recorded in the Phase 2 companion.
- Trusted enterprise identity API contract, failure behavior and stable user identifier; do not trust client-supplied identity. Exact credential provisioning, storage, expiration/revocation and asynchronous use are unselected.
- MinerU API contract: accepted formats, async/sync behavior, output layout/source coordinates, assets, resource limits, cancellation, versioning and retry semantics; determine whether supplementary format handling is needed.
- WS API contract: authenticated document creation, Markdown representation, attachment references, embedded converted images/assets, permissions, conflict and remote reconciliation behavior.
- Internal AI endpoint capabilities and entitlement enforcement, approved use of document text/image payloads, token limits and evaluations.
- Conceptual domain entities, consistency rules and lifecycle/job protocols are approved in Phase 3. Physical persistence, API contracts, migration, administrator policy and detailed backup/deletion implementation remain open.
- Remaining quantitative acceptance criteria, security/operational review, independent backup provisioning and rollout plan.

Major architectural decisions require owner approval before implementation. No backend framework, language, database, queue, storage technology or deployment stack is selected. This baseline is intentionally sanitized: no company identifier, private endpoint, credentials, infrastructure addresses or nonpublic operational data.

## 11. Next phase

Phase 3 requirements and invariants are approved; proceed to Phase 4 system architecture and technology selection. See ADR-008–016 and the WS assessment handoff. Subsequent designs must trace back to the FR/AP IDs and approved ADRs, document assumptions and alternatives, and obtain owner approval before implementation. Any change to an approved ADR requires an explicit superseding decision.

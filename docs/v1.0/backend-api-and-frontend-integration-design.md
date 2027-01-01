# a2md V1.0 — Backend API and Frontend Integration Design

**Status:** Phase 5 owner-approved (API01–API10; 148 decisions).  
**Decision date:** 2027-01-01  
**Scope:** Functional API contracts and acceptance strategy, not implementation authorization.  
**References:** [Phase 1](requirements-and-architectural-principles.md), [Phase 2](deployment-workload-and-operational-requirements.md), [Phase 3](core-domain-model-and-consistency-requirements.md), [Phase 4](system-architecture-and-technology-selection.md).

## 1. Baseline and principles

The document-centric workflow is Import → Convert → Review → Verify → Approve → Deliver. Individual preparation is private; downstream collaboration belongs in WS. Enterprise identity, MinerU, AI and WS are backend adapters. No direct browser access to provider APIs or storage. The backend is authoritative until confirmed selected-package handover, then WS is authoritative. Local cleanup is independent of remote publication. Owner-scoped fingerprint history survives handover until user deletion; no cross-owner duplicate signals.

The accepted V0.9.0 UI (tag `v0.9.0-ui-prototype`, immutable commit `97f8692373cb1e001d10f4d57698067f5354fa81`) remains the visual/interaction baseline; 9.7/10 assessment, 69/69 deterministic tests, 40/40 Chrome/Edge suites, 25/25 matched screenshot pairs are historical prototype results, not V1.0 results. Preserve application assets, release refs and pinned Pages demo in this documentation phase. GitHub authoritative; Gitee one-way mirror.

Use Python/FastAPI, PostgreSQL, managed artifact storage, durable database-backed worker, external adapters and incremental buildless frontend as approved in Phase 4. Exact endpoint schemas, OpenAPI artifact, versioned implementation and dependency choices are subsequent approved implementation work. Examples and route names below describe intended contracts, not deployed services. All routes below are relative to /api/v1 unless explicitly stated; deployment health probes are separate.

## 2. Decision register

| Area | Topic | Approved range | ADR |
|---|---|---|---|
| API01 | API conventions and contract principles | API01.1–API01.12 | [ADR-27](adr/027-rest-api-contracts.md) |
| API02 | Identity and workspace initialization | API02.1–API02.12 | [ADR-28](adr/028-identity-workspace-initialization.md) |
| API03 | Document import and source artifacts | API03.1–API03.14 | [ADR-29](adr/029-document-import-source-artifacts.md) |
| API04 | Conversion jobs, attempts and batches | API04.1–API04.15 | [ADR-30](adr/030-conversion-job-apis.md) |
| API05 | Markdown revisions and source mapping | API05.1–API05.15 | [ADR-31](adr/031-markdown-revisions-source-mapping.md) |
| API06 | Verification, review and approval | API06.1–API06.16 | [ADR-32](adr/032-verification-review-approval.md) |
| API07 | WS delivery, conflict resolution and history | API07.1–API07.16 | [ADR-33](adr/033-ws-delivery-reconciliation-history.md) |
| API08 | Document library, search and lifecycle | API08.1–API08.15 | [ADR-34](adr/034-library-lifecycle-retention.md) |
| API09 | Preferences, notifications and operational APIs | API09.1–API09.15 | [ADR-35](adr/035-preferences-notifications-operations.md) |
| API10 | Frontend integration, contract validation and acceptance | API10.1–API10.18 | [ADR-36](adr/036-frontend-integration-api-acceptance.md) |

## 3. Approved functional contracts

### API01 — API conventions and contract principles

Alternatives: unversioned CRUD, RPC-only or resource-oriented REST. Adopt the latter with explicit domain actions; semantic invariants cannot be fully encoded in schemas.

- **API01.1** — Versioned same-origin REST under /api/v1; resources and explicit domain actions, not direct database CRUD for workflows.
- **API01.2** — Opaque server-generated identifiers; identity and ownership come from trusted server context, never caller-selected owner IDs.
- **API01.3** — Use snake_case fields, lowercase enum values, ISO 8601 UTC timestamps and integer byte counts; explicit null when unknown.
- **API01.4** — Direct resource representations; 200 reads/updates, 201 creation, 202 only after durable asynchronous admission, 204 when no response body.
- **API01.5** — Structured problem-details errors with stable machine code and request_id; safe user-facing detail, no secrets or raw provider payloads.
- **API01.6** — 401 missing trusted identity, 403 forbidden, 404 hidden foreign resource; 409 domain conflict, 412 stale If-Match, 428 missing required precondition; 413/415/422/429/503 for limits, validation, admission and availability.
- **API01.7** — Owner- and operation-scoped idempotency keys, canonical effective request fingerprint and atomic admission; identical replay returns existing outcome, changed request conflicts.
- **API01.8** — Use ETag/If-Match or explicit expected domain context versions for conditional mutation; do not silently overwrite stale state.
- **API01.9** — Bounded cursor pagination, deterministic order and scope-bound opaque cursors; no unlimited list payloads.
- **API01.10** — Batch admission and results independently per item; explicit rejected items, no hidden expansion or rollback of successful independent items.
- **API01.11** — Separate durable async intent from external execution and result; cancellation is an action, never inferred from disconnected HTTP.
- **API01.12** — Version-controlled OpenAPI plus semantic contract tests; API contract is business meaning as well as shape.

### API02 — Identity and workspace initialization

Alternatives: separate login, automatic trust of browser identity, enterprise-backed identity. Use existing enterprise integration and private workspaces; exact trust/delegation Phase 6.

- **API02.1** — Use trusted enterprise identity integration; no assumed OAuth flow, untrusted identity headers or separate login page.
- **API02.2** — Map stable non-reassignable enterprise subject to internal opaque employee ID; no employee identifier supplied by browser to select workspace.
- **API02.3** — POST /workspace/initialize with empty body, atomic just-in-time provisioning; 201 new, 200 existing.
- **API02.4** — GET /me read-only identity representation; GET /workspace lightweight personal summary.
- **API02.5** — Capabilities distinguish available, not_entitled, credential_required, credential_invalid, temporarily_unavailable and unknown.
- **API02.6** — Separate entitlement, credential validity and service availability; no chargeable probes for routine capability discovery or assumed key provisioning mechanism.
- **API02.7** — First authorized visit empty; no prototype fixtures or browser backup migration.
- **API02.8** — Resume last usable document only after owner/access/lifecycle validation; no automatic processing on startup.
- **API02.9** — Return bounded active-operation and unread summary; lazy detailed retrieval.
- **API02.10** — Identity failure: 401/403/503 according to cause; fail closed, preserve durable data and authorized jobs.
- **API02.11** — Bind requests and presentation to identity context; clear old cache on identity transition, preserve same-user unsaved memory on transient failure without exposing to another user.
- **API02.12** — No local registration/logout claims; operator entitlement distinct from ownership; no operator content access by default.

### API03 — Document import and source artifacts

Alternatives: synchronous upload+conversion, direct S3 access, staged import. Adopt staged, owner-scoped streaming and validation; provider limits are separate from product source limits.

- **API03.1** — Separate import intent from document; support local upload and authorized WS reference through WS API only.
- **API03.2** — POST /imports returns 201 for local intent, 202 for WS retrieval; no auto-convert.
- **API03.3** — PUT /imports/{id}/content streams raw whole-file body; 202 after durable bytes and validation intent. Reserve capacity before receipt.
- **API03.4** — Validate supported types, actual bytes and SHA-256; product maximum 200,000,000 bytes and 1,000 pages/slides; reject corrupt/encrypted sources with actionable error; actual provider limits separately qualify.
- **API03.5** — Import states awaiting_content, queued, transferring, validating, awaiting_decision, succeeded, failed, cancelled, expired; distinguish document_created, existing_document_selected, previous_delivery_selected outcomes.
- **API03.6** — GET /imports/{id}; POST /imports/{id}/resolve, /cancel, /retry. Retry whole file initially, not overwrite acknowledged source.
- **API03.7** — Owner-only duplicate lookup by verified content fingerprint; no cross-user signals or physical dedup.
- **API03.8** — Duplicate decision: resume active/archived, explicitly restore Trash, return prior delivery link or explicitly reprocess as new document.
- **API03.9** — POST /import-batches, GET /import-batches/{id}, POST /import-batches/{id}/cancel; at most 100 independent file intents.
- **API03.10** — Atomic source registration and document creation after validation; staged bytes separate with short expiration; no partially registered source.
- **API03.11** — GET /documents/{id}/source exposes immutable metadata and authorized representations, not storage paths.
- **API03.12** — POST /documents/{id}/source/preview-jobs for independent preview generation.
- **API03.13** — GET /artifacts/{id}; GET/HEAD /artifacts/{id}/content authorized range support 206/416; no direct filesystem or WS S3 access.
- **API03.14** — Keep original immutable, preview independent, transfer/time/capacity checks and cleanup recoverable; source retention follows lifecycle/handover.

### API04 — Conversion jobs, attempts and batches

Alternatives: synchronous RPC, remote job directly exposed, local durable job abstraction. Use local authority, separate attempts/results and fair execution.

- **API04.1** — GET /conversion-profiles exposes qualified profiles, subject to actual service capability.
- **API04.2** — POST /conversion-jobs freezes document_id, source_id, mode and profile_id; 202 after durable admission; initial vs reconversion.
- **API04.3** — GET /conversion-jobs and /conversion-jobs/{id} expose own jobs only.
- **API04.4** — Job states queued, running, cancellation_requested, reconciling, succeeded, failed, cancelled; stage/progress separate; unknown percent null, no invented ETA.
- **API04.5** — Fair eligible FIFO; initially one remote conversion per owner, global safe capacity pending; no other owner's queue information.
- **API04.6** — POST /conversion-jobs/{id}/cancel records logical cancellation; physical execution/late result protection separate, release capacity only when safe.
- **API04.7** — POST /conversion-jobs/{id}/retry reuses frozen intent; re-download/normalize retained result when possible; new physical attempt only when needed and safe.
- **API04.8** — Reconcile uncertain submission/remote state before unsafe repeat; retain source and recovery evidence.
- **API04.9** — GET /conversion-jobs/{id}/attempts and GET /conversion-attempts/{id}; distinct physical attempts and recovery work.
- **API04.10** — GET /conversion-results/{id} metadata; result immutable and separate from draft.
- **API04.11** — Auto-adopt initial result only if current eligible document has no draft; reconversion produces candidate, never overwrites existing edits.
- **API04.12** — POST /conversion-batches max 100; durable immutable membership and explicit per-item admission failures.
- **API04.13** — GET /conversion-batches and /conversion-batches/{id}; GET /conversion-batches/{id}/jobs; bounded, honest aggregates.
- **API04.14** — POST /conversion-batches/{id}/cancel, /retry; independently eligible items, no rollback or duplicate successful jobs.
- **API04.15** — Preserve browser independence, restart recovery, cancellation and retry semantics; no job action deletes source.

### API05 — Markdown revisions and source mapping

Alternatives: mutable text only, branch/merge history, linear snapshots. Use linear immutable checkpoints and revision-specific evidence, addressing R04 and R05.

- **API05.1** — GET /documents/{id}/draft returns saved content, draft version and ETag; draft version distinct from immutable revision.
- **API05.2** — PUT /documents/{id}/draft initially full text with If-Match; 200 updated representation, 412 stale, 428 absent, 409 ineligible; no silent overwrite.
- **API05.3** — POST /documents/{id}/draft conditional idempotent actions (create_checkpoint, restore_revision, adopt_conversion_result, confirm_mapping); return updated draft.
- **API05.4** — Checkpoint preserves acknowledged edits; meaningful immutable full snapshots; no checkpoint per keystroke.
- **API05.5** — GET /documents/{id}/revisions and /revisions/{rid}; owner-scoped history preserved during preparation, no individual revision deletion.
- **API05.6** — Restore revision creates new revision and never restores prior approval; adoption of reconversion candidate explicit and preserves current work.
- **API05.7** — GET /conversion-results/{id}/markdown; immutable result independent from editable content.
- **API05.8** — POST /documents/{id}/comparisons with two explicit draft-version/revision/result operands; bounded deterministic text/structural diff, truncation indicated.
- **API05.9** — GET draft/revision /blocks and /mappings; stable logical block IDs and version-specific mapping records.
- **API05.10** — GET /documents/{id}/source/regions; many-to-many mapping to actual source regions.
- **API05.11** — Text offsets zero-based Unicode code points, inclusive start/exclusive end; displayed line/page one-based, machine page/slide/table-cell indices zero-based.
- **API05.12** — Normalized top-left bounding boxes [xmin,ymin,xmax,ymax], actual representation and rotation; no fabricated geometry.
- **API05.13** — Mapping provenance engine/deterministic/heuristic/user_confirmed distinct from validity valid/needs_reinspection/unmapped/not_applicable.
- **API05.14** — Manual confirmation/correction uses existing valid region, advances draft context, preserves history and invalidates dependencies as appropriate.
- **API05.15** — Immediately invalidate affected evidence on edits, reject obsolete async outputs; dependency-aware reinspection with conservative fallback, no AI on each edit.

### API06 — Verification, review and approval

Alternatives: implicit approval, blocking all unverified content, explicit quality confirmation with soft warnings and hard technical guards. Adopt explicit revision/context-bound records.

- **API06.1** — GET /verification-profiles exposes deterministic and authorized optional AI profiles, including availability separately.
- **API06.2** — POST /verification-plans with current saved draft version, full/stale_and_unassessed/selected_scope; explain reuse/coverage; no AI execution during planning.
- **API06.3** — POST /verification-runs validates plan and expected draft version, atomic checkpoint/freeze/durable admission.
- **API06.4** — GET /verification-runs and /verification-runs/{id}; POST /verification-runs/{id}/cancel, /retry; GET /verification-runs/{id}/check-results.
- **API06.5** — Partial valid evidence survives execution failure; detected finding is not failure of run; avoid blind retry of uncertain AI call/usage.
- **API06.6** — GET /documents/{id}/findings and GET /findings/{id}; distinguish validity current/stale/retired from human disposition.
- **API06.7** — GET/POST /findings/{id}/decisions; explicit confirm/resolve/dismiss/accept_as_is/reopen; no bulk finding decisions.
- **API06.8** — Keep historical decisions; human resolution and automated pass separate, no invented verification evidence.
- **API06.9** — GET /documents/{id}/quality with opaque quality_context_version independent of draft; advance only decision-relevant changes.
- **API06.10** — Coverage distinguishes assessed applicable, passed/findings, stale, unassessed, not applicable, execution failed; unavailable AI separate, no unsupported accuracy score.
- **API06.11** — GET /documents/{id}/review and GET/POST /documents/{id}/review-records; explicit revision-bound start/complete/reopen.
- **API06.12** — GET /documents/{id}/approval-context; hard blockers vs soft warnings; no checkpoint on read.
- **API06.13** — POST /documents/{id}/approvals validates exact draft/base revision/quality context and acknowledged warning codes; atomic checkpoint, immutable approval snapshot.
- **API06.14** — GET /documents/{id}/approvals; GET /approvals/{id}; POST /approvals/{id}/withdraw; derived not_approved/current/stale/withdrawn, no auto revive.
- **API06.15** — Approval personal quality confirmation; explicit ack if verification active; newly material/high findings make approval stale. No AI approval.
- **API06.16** — POST /verification-batches, GET /verification-batches/{id}, POST /verification-batches/{id}/cancel; independent jobs, explicit AI level, no bulk review/approval/resolve.

### API07 — WS delivery, conflict resolution and history

Alternatives: publish directly, overwrite existing notes, durable frozen handover with reconciliation. Use the latter and independent cleanup; WS capability benchmark pending.

- **API07.1** — GET /ws/destinations and /ws/destinations/{id}: opaque authorized discovery; revalidate permission and target at use, no direct S3 access.
- **API07.2** — POST /delivery-plans with document, expected draft/quality context, destination, title and include_original (default true); no remote write.
- **API07.3** — Original omission explicitly acknowledged, still removed locally after confirmed package; all required referenced assets included, no internal evidence by default.
- **API07.4** — POST /delivery-jobs validates plan/context/acknowledgments, checkpoints and durably freezes package (202); no implicit approval, protected from conflicting mutation.
- **API07.5** — GET /delivery-jobs and /delivery-jobs/{id}; states queued, preparing, uploading, publishing, confirming, reconciling, succeeded, failed, cancelled; conflict independent, honest progress.
- **API07.6** — GET /delivery-jobs/{id}/attempts and /delivery-attempts/{id}; durable external side-effect evidence and staged assets tracked.
- **API07.7** — POST /delivery-jobs/{id}/retry: reuse intent, reconcile uncertain side effects before repeat, no ordinary overwrite or merge.
- **API07.8** — POST /delivery-jobs/{id}/cancel: logical cancel, preserve published remote note, reconcile uncertainty before cleanup.
- **API07.9** — POST /delivery-jobs/{id}/conflict-decisions with conflict ID; rename/suffix/alternate/cancel, no overwrite; revalidate target; cannot change uncertain target.
- **API07.10** — Same-job recovery protects known remote identity and concurrent downstream edits; do not overwrite independent WS modifications.
- **API07.11** — GET /delivery-jobs/{id}/receipt: durably confirmed selected package, WS note/destination, required assets and original if selected, actual evidence.
- **API07.12** — Confirmed receipt atomically establishes terminal preparation and lightweight history/cleanup intent; WS authoritative afterward.
- **API07.13** — GET /delivery-jobs/{id}/cleanup with pending/running/completed/failed; retry cleanup independently, no redelivery; retained content removed safely including original/revisions.
- **API07.14** — GET /history/source-deliveries and /history/source-deliveries/{id}; owner-only source fingerprint metadata, GET /history/source-deliveries/{id}/ws-link on demand.
- **API07.15** — DELETE /history/source-deliveries/{id} deletes local history only, removes duplicate lookup if no other record; internal recovery markers cannot recreate visible history; never delete WS note.
- **API07.16** — POST /delivery-batches (max 100), GET /delivery-batches/{id}, POST /delivery-batches/{id}/cancel, /retry; independent per-document exact acknowledgment, no auto approval or rollback.

### API08 — Document library, search and lifecycle

Alternatives: single status field and ordinary CRUD deletion versus independent state dimensions and explicit protected lifecycle actions. Adopt latter with current-content search and frozen selection.

- **API08.1** — GET /documents default active; include imported unconverted, exclude delivered/deleted terminal content; lightweight independent state dimensions.
- **API08.2** — GET /documents/{id} inspector with eligible actions; GET /documents/summary scoped counts and active collection shortcuts.
- **API08.3** — Search q whitespace AND across metadata/current saved Markdown; no binaries/historical bodies/WS corpus; search_match metadata_matched, markdown_required, matched_fields; exclude stale removed text.
- **API08.4** — Filters lifecycle, q, collection_id, uncategorized, repeated tag_id (AND), source_type, conversion_state, review_state, approval_state, delivery_state, source_available; sort_by/order/limit/cursor, proposed approved default 60, stable ID tie, null last, scope-bound cursor.
- **API08.5** — CRUD /collections, /tags: flat, one collection per document, many tags; trim/NFC, case-insensitive owner uniqueness, separate namespaces.
- **API08.6** — Rename stable ID, deletion unlinks all scopes rather than deleting docs; no Trash edits except global unlink cleanup; organization does not change revision, approval or retention.
- **API08.7** — GET/PATCH /documents/{id}/organization conditional ETag; nullable collection, replacement tag_ids when supplied.
- **API08.8** — POST /document-selections explicit IDs or matching filter, frozen owner-bound expiring set, cap 500 reject too broad (conversion/delivery 100).
- **API08.9** — POST /document-action-plans exact eligible subset and blocked counts; POST /document-bulk-actions, GET /document-bulk-actions/{id}; durable admission/idempotency, per-item revalidation and never expand selection; organization/lifecycle only, not approval.
- **API08.10** — GET/POST /documents/{id}/lifecycle separate ETag; actions archive/unarchive/trash/restore/extend/permanently_delete; no manual delivered transition.
- **API08.11** — Archive editable, inactivity exempt but quota charged; Trash read-only, restore to prior lifecycle and renew inactivity; unarchive renews; no content/approval changes.
- **API08.12** — Retention server time last meaningful activity: day 30 warning, 7d grace, day 37 Trash; actual Trash entry +23d warning +30d purge (normal days 60/67); no viewing/polling/organization renewal.
- **API08.13** — Persist required warning before transitions, delay if warning failed or protected; no read acknowledgment required, explicit extend available.
- **API08.14** — Permanent deletion only eligible Trash with confirmed plan/conditional idempotent action, 202 after logical deletion+durable cleanup; GET /document-deletions/{id}; immediately hidden, restricted minimal recovery markers, backup expiry independent.
- **API08.15** — Atomic lifecycle/operation compatibility; archive during conversion only if compatible, delivery freezes conflicts, active/uncertain work protected from Trash/delete; pins protect physical content. Never delete WS assets.

### API09 — Preferences, notifications and operational APIs

Alternatives: browser-local settings/backup, comprehensive admin UI, narrow personal APIs plus restricted operations. Adopt narrow split with independent backup production gate.

- **API09.1** — Server-authoritative personal preferences, device-local transient presentation only; owner-scoped across devices.
- **API09.2** — Typed versioned preference schema: general/startup, workspace/editor, qualified conversion/verification profile, inspector and WS destination/original inclusion; no policy override.
- **API09.3** — GET/PATCH /preferences with ETag/If-Match partial updates; POST /preferences/reset explicit non-destructive confirmation; immediate save, no global Save.
- **API09.4** — Stored defaults distinct from effective authorization; validate at admission, no silent credential/profile/destination substitution; frozen jobs unchanged.
- **API09.5** — Durable in-app notifications required; toast supplementary, external channels optional; notifications survive restart/browser closure.
- **API09.6** — Meaningful retention/storage/job failure/conflict/handover/service events; severity, aggregation and dedup, no routine per-stage spam.
- **API09.7** — GET /notifications and /notifications/{id}; PATCH /notifications/{id} read state; POST /notifications/read bounded selected set/snapshot; unread summary independent of domain actions.
- **API09.8** — Retention warning durably recorded before automatic transition, full grace after warning; dedupe per cycle, supersede old reminders, no read ack required, warning evidence independent of UI notification lifetime.
- **API09.9** — GET /workspace/storage owner usage by source/artifacts/revisions/cache, charged usage, reservations, reclaimable, quota, capacity status and measurement time; count each owned reference once.
- **API09.10** — Global physical utilization initial 75% warning, 90% critical; reserve capacity, reject unsafe increases, preserve acknowledged work, no arbitrary automatic deletion.
- **API09.11** — GET /workspace/operations bounded owner-only consolidated summary; original job APIs authoritative, support adaptive polling.
- **API09.12** — Authorized source/Markdown downloads, not handover; GET /about actual version/capabilities; remove full browser backup/restore/clear and prototype tools; no portable full-workspace format initially.
- **API09.13** — Separate /operations/ namespace with verified operator entitlement; no automatic cross-owner document access; exact authorization Phase 6.
- **API09.14** — GET /operations/overview, /dependencies, /queues, /storage, /backups, /alerts; restricted /health/live and /health/ready; redacted aggregate diagnostics, independent dependency outage not restart loop.
- **API09.15** — GET /operations/backups and /backups/{id}; POST /operations/backup-runs (authorized audited durable admission), GET /operations/backup-runs/{id}; independent storage, 4h RPO/RTO, 14d retention and integrity; no browser backup download or restore endpoint; controlled maintenance restore/reconcile before resume.

### API10 — Frontend integration, contract validation and acceptance

Alternatives: rewrite, direct HTTP replacement, incremental modularization; choose incremental with OpenAPI and layered acceptance. No implementation authorization.

- **API10.1** — Incremental module extraction around unified API boundary; preserve V0.9.0 HTML/CSS/JS and interaction semantics, no framework rewrite.
- **API10.2** — Separate backend domain/job/preferences, WS delivered content, browser transient cache/unsaved input and presentation state.
- **API10.3** — Unified same-origin API client for versions, identity, errors, deadlines, cancellation, correlation, ETag, idempotency and safe retry; no direct external-service calls.
- **API10.4** — Identity-bound startup: shell, trusted identity, initialize, preferences/capabilities/summary, validated resume, lazy detail; clear old owner cache and reject stale responses, no automatic jobs or separate login.
- **API10.5** — Adaptive consolidated polling visible active initially 2–3s, suspend when no jobs, hidden backoff, immediate foreground refresh, stale indication, notifications separate; browser closure does not cancel.
- **API10.6** — Responsive local editing, debounce (illustrative 500–1000ms), serialize/coalesce saves with expected version, preserve unsaved memory, distinguish save states and old responses; W06 request acknowledgment separate.
- **API10.7** — Cross-tab/device optimistic conflict: 412 preserve input, compare/reconcile explicitly, no last-write-wins, CRDT or collaborative locks.
- **API10.8** — Flush acknowledged content before checkpoint-sensitive actions; validate current revision/quality/plan and exact warning ack; replan/reconfirm if changed, never auto approve.
- **API10.9** — Formal design + version-controlled OpenAPI + executable semantic contract tests; HTTP shapes, headers, enums, errors, binary, auth and pagination covered.
- **API10.10** — Preserve buildless JavaScript with lightweight JSDoc/type/schema checks; generation tooling conditional; centralized contract constants; no runtime TypeScript rewrite.
- **API10.11** — Version /api/v1, compatibility checks including enum and semantic changes; coordinated release, handle stale browser tabs after upgrade, no premature parallel version support.
- **API10.12** — Central error mapping per API01; bounded read retry, same idempotency key for safe replay, revalidate stale edits, reconcile unknown mutation outcomes; no blind approval/delete/delivery repeat.
- **API10.13** — Layered domain/unit/contract, real PostgreSQL/artifact integration, adapter fixtures, frontend deterministic, browser E2E, real-service, fault injection and pilot tests; pytest candidate and retain Node tests where appropriate.
- **API10.14** — Environment isolation; synthetic identities and fixtures only in tests, qualified internal services in staging/pilot, no production mock auth/scenario tools, no prototype backup as evidence.
- **API10.15** — Preserve visual/interaction baseline and keyboard/responsive behavior; Chrome and Edge Windows/macOS required, Safari/Firefox/actual screen reader deferred; reproducible fixtures and review necessary changes.
- **API10.16** — Complete source-to-WS end-to-end journeys including confirmed cleanup/history, duplicate owner isolation, batch, edits, findings, conflicts, partial/uncertain delivery, lifecycle/restart/restore.
- **API10.17** — W06 targets and 5/10/20 active-user scenarios; 200 MB/1000 pages/100-file product boundaries separate from provider capacity. Test T14 reference, benchmark-dependent production sizing and throughput.
- **API10.18** — Requirement-traceable milestone, pilot and production gates; approved security, contracts, E2E, real service, permissions, browser, retention, independent backup/restore, performance, no blocking defects and owner authorization.

## 4. Cross-domain endpoint inventory and consistency

The route inventories in section 3 are the contract catalog; this table groups them by authority. Path parameters refer to opaque owner-scoped IDs; nested resource checks must verify relationships, not just independent ownership. All mutation preconditions and applicable idempotency rules remain in effect. Detailed request/response schemas, exact optional parameters, enum expansion and error code catalog are implementation contract work, not established by endpoint names alone.

| Route families | Authority | Coordination |
|---|---|---|
| /me, /workspace, /workspace/initialize | Trusted principal and workspace | Fail closed; JIT atomic; no owner selector |
| /imports, /import-batches, /artifacts, /documents/{id}/source | Import and source | Reserve, stream, validate, fingerprint, register |
| /conversion-profiles, /conversion-jobs, /conversion-attempts, /conversion-results, /conversion-batches | Conversion intent/attempt/result | Durable admission, reconcile remote effects, explicit candidate adoption |
| /documents/{id}/draft, /revisions, /comparisons, /blocks, /mappings, /source/regions | Draft and revision-scoped evidence | Conditional edit, checkpoint, exact operands, invalidate dependencies |
| /verification-profiles, /verification-plans, /verification-runs, /verification-batches, /findings, /documents/{id}/quality, /review, /review-records, /approval-context, /approvals | Quality and personal confirmation | Coverage distinct from execution; revision/context-bound decisions |
| /ws/destinations, /delivery-plans, /delivery-jobs, /delivery-attempts, /delivery-batches, /history/source-deliveries | Selected-package delivery | Freeze, conflict/reconciliation, confirmed receipt, independent cleanup |
| /documents, /collections, /tags, /document-selections, /document-action-plans, /document-bulk-actions, /document-deletions, /documents/{id}/organization, /lifecycle | Library and lifecycle | Current content only, bounded frozen selections, canonical eligibility, logical disposal |
| /preferences, /notifications, /workspace/storage, /workspace/operations, /about | Personal workspace | Own state only, no policy/authorization override |
| /operations/*, /health/live, /health/ready | Restricted operations/deployment | No routine owner content access; separate verified ops entitlement |

A document's lifecycle, conversion, review, approval, delivery and cleanup are independent dimensions. Context versions must be revalidated atomically with consequential transitions. A timeout or browser request abort is not proof of operation failure; discover/reconcile prior durable intent before replay. Acknowledged edits are preserved; stale versions never silently overwrite. Delivery success requires confirmed selected package (all required assets, original if selected), not merely remote request acceptance. Logical deletion hides content; physical cleanup honors pins. No local action removes a WS note. After restore, reconcile prior delivery/deletion effects before enabling execution.

## 5. Acceptance traceability and test strategy

All items are planned, unexecuted scenarios. Ranges capture approved discussion catalogs; group descriptions identify relevant requirements for subsequent individual test-case specification. They do not claim executable tests or independent coverage counts. API01 requirements are cross-cutting across every group. Numbered ranges contain 322 scenario identifiers; overlapping layers must not be counted as independent executed tests.

| Decision group | Planned catalog | Coverage |
|---|---|---|
| API01 | Contract checks (unnumbered) | HTTP status/shape, owner isolation, conditional mutation, replay, pagination, batch admission, semantic OpenAPI validation |
| API02 | IDT01–IDT18 (18) | trusted identity, first visit, capabilities, resume, failure, switching identity and operator boundary |
| API03 | IMT01–IMT30 (30) | admission, streaming/limits, hash, same-owner duplicate, WS import, validation, batch, artifact range, interruption and cleanup |
| API04 | CVT01–CVT30 (30) | durable admission, fair scheduling, attempts, cancellation, uncertainty, late result, batch/retry and adoption |
| API05 | MDT01–MDT32 (32) | conditional save, checkpoint, history, comparison, restore, candidate, source geometry and invalidation |
| API06 | VRT01–VRT34 (34) | profile/entitlement, plan/freeze, partial evidence, decisions, quality coverage, review/approval and independent batch |
| API07 | DLT01–DLT34 (34) | destination, freeze, conflicts, attempts, uncertain publication, selected package receipt, cleanup, dedup history and batch |
| API08 | LBT01–LBT34 (34) | library, current search, scoping, organization, frozen selection, archive/Trash, warning, delete and operation races |
| API09 | POT01–POT44 (44) | preferences, capability constraints, notifications, retention, quota, polling, export, operator boundary, backup/recovery |
| API10 | FAT01–FAT66 (66) | modular integration, identity, polling, saves/conflicts, checkpoint, contracts, errors, test isolation, UI, E2E, performance and gates |

### Detailed final-section acceptance groups

| Range | Coverage |
|---|---|
| POT01–06 | Preferences, partial update, validation, concurrency, reset and isolation |
| POT07–10 | Revoked AI, inaccessible destination, frozen intent, invalid defaults |
| POT11–16 | Durable notifications, pagination, unread, isolation, dedup and aggregation |
| POT17–22 | Warning and failure/grace, restore, archive, protection |
| POT23–27 | Usage, reservation, Trash, cleanup, quota/global capacity |
| POT28–30 | Consolidated polling and authoritative job status |
| POT31–33 | Authorized download, no prototype restore, no handover |
| POT34–38 | Operator authorization, isolation, redaction, degradation, probes |
| POT39–44 | Backup admission, consistency, failure, RPO, restoration, reconciliation |
| FAT01–05 | Modular boundary and state authority |
| FAT06–10 | Identity, initialization, stale response isolation |
| FAT11–15 | Polling, network recovery, background execution |
| FAT16–22 | Autosave, acknowledgment, conflicts, unsaved input |
| FAT23–27 | Checkpoint synchronization and stale plans |
| FAT28–32 | OpenAPI, schema, typing, compatibility |
| FAT33–38 | Errors, idempotency, uncertain outcomes and recovery |
| FAT39–44 | Test separation and real adapter qualification |
| FAT45–49 | UI regression, responsiveness, accessibility, browsers |
| FAT50–56 | Cross-domain workflow and failures |
| FAT57–62 | Concurrency, boundary workload, responsiveness |
| FAT63–66 | Release evidence, operational readiness, owner acceptance |

Use domain/unit tests, API contract tests, actual PostgreSQL/artifact integration, controlled external adapter fixtures, frontend deterministic and browser E2E tests, real internal-service qualification, fault injection and pilot/UAT. pytest is a candidate; retain appropriate existing Node tests. Test doubles are not production integration evidence. Separate development, testing, staging and production identities, data and service credentials. No production mock authentication/failure controls. Use representative Chinese/English technical corpus and reproducible visual fixtures. Chrome/Edge on Windows and macOS required; Safari, Firefox and actual screen-reader testing deferred.

W06 healthy typical interactive targets: initial workspace 3s; navigation/search 500ms; open Markdown 1s; first source page 2s; no perceptible edit lag; save acknowledgment 500ms; light API p95 500ms; observable job status freshness 5s. Exercise 5/10/20 active users. Availability objective 99.5%, not SLA. Product boundary 200 MB source, 1,000 pages/slides, 100-file batch; independent actual MinerU request limits, throughput and splitting feasibility require qualified evidence. No claim every extreme is sustainable concurrently.

**Gate separation:** implementation milestone = independently verifiable approved vertical slice; pilot-ready = complete qualified core flow plus secure operational readiness; production-ready = required contracts, workflows, service tests, isolation, browser tests, retention and recovery, measured performance, no blockers and owner approval. Independent backup storage not yet provisioned; production blocked until independent backup and coordinated restoration/reconciliation demonstrated (4h disaster RPO/RTO and 14d retention). Routine restarts preserve acknowledged state. No secure-erasure claim for retained historical backup bytes.

## 6. Remaining gates and deferred items

- Phase 6: trusted identity binding, delegation/key lifecycle, authorization matrix, isolation and threat model, secret and artifact handling, logging/privacy, operational access, backup protection and recovery evidence.
- Actual MinerU and WS capabilities, tested formats/limits, throughput and safe remote concurrency; benchmark handoffs are not results. Source product limits are not provider request limits; any revised limits or split policy require explicitly recorded reconciled design.
- Production host sizing, quotas, notification display retention, staging expiration, alert channels, precise measurement/availability protocol and operator roles pending.
- Phase 7 implementation and acceptance milestones to be approved separately; no code, migration, deployed endpoints, OpenAPI implementation or executed production acceptance is authorized by Phase 5.

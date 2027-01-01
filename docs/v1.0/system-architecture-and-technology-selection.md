# a2md V1.0 — System Architecture and Technology Selection

**Status:** Accepted (owner approved A01–A10); Phase 4 complete.  
**Date:** 2027-01-01  
**Scope:** Architecture and technology selection baseline; not an implementation authorization, detailed API/schema contract, benchmark report or production readiness declaration.

**Baselines:** [Phase 1 — Product requirements](requirements-and-architectural-principles.md), [Phase 2 — Deployment/workload/operations](deployment-workload-and-operational-requirements.md), [Phase 3 — Domain model and invariants](core-domain-model-and-consistency-requirements.md). Preserve all binding D/W/DM requirements and later explicit amendments (W04 retention, DM08.3 selected package). The V0.9.0 prototype tag `v0.9.0-ui-prototype`, immutable release commit `97f8692373cb1e001d10f4d57698067f5354fa81`, and pinned GitHub Pages demonstration remain unchanged.

This sanitized public design excludes real employee information, credentials, confidential service addresses, private deployment configuration and nonpublic benchmark results. Approved selections are binding design decisions; candidate libraries/versions, illustrative intervals/capacity estimates and benchmark-dependent limits are not finalized. All acceptance scenarios below are proposed verification obligations, not executed tests.

## 1. System overview

```mermaid
flowchart TD
    E[Employee browser] --> G[Same-origin HTTPS gateway and static frontend]
    G --> A[FastAPI application]
    A --> DB[(PostgreSQL: business records, Markdown, durable jobs)]
    A --> FS[(Managed persistent artifact filesystem)]
    W[Python durable workers and maintenance] --> DB
    W --> FS
    A --> I[Enterprise identity adapter]
    A --> S[WS adapter]
    W --> M[MinerU adapter]
    W --> L[Enterprise AI adapter]
    W --> S
    I --> ID[Enterprise identity service]
    M --> MI[MinerU remote execution]
    L --> AI[Enterprise AI service]
    S --> WS[WS notes and authorized attachments]
    DB -. coordinated recovery point .-> B[Independent backup destination]
    FS -. referenced immutable artifacts .-> B
```

One application codebase, one database per environment, separate API and worker process lifecycles, four external service adapters, initially one application host. Original bytes, derived required artifacts and review evidence stay in a2md during preparation. Domain decisions, draft/revisions, finding decisions, approvals and operations are server-owned. Identity is enterprise-owned; remote processing state is provider-owned while the accepted local conversion result is a2md-owned. WS is authoritative for the delivered package and its ACLs; verified durable handover terminates preparation. Respect DM08.3: default original attachment, explicit Markdown-only permitted, required referenced assets always delivered, local preparation cleanup after confirmed package handover, retain only lightweight owner-scoped history, never reconstruct missing preparation from a simulated snapshot or delete downstream content. History follows W04 including user-controlled history deletion. UI status derives from authoritative independent state dimensions; no blanket workflow status or false success on partial operations.

## 2. Accepted decision register

| Area | Coverage | ADR |
|---|---|---|
| A01 — Overall architectural style | A01.1–A01.7 | [ADR-17](adr/017-modular-monolith.md) |
| A02 — Backend application and runtime | A02.1–A02.10 | [ADR-18](adr/018-python-backend-runtime.md) |
| A03 — Metadata persistence and database | A03.1–A03.13 | [ADR-19](adr/019-postgresql-metadata-persistence.md) |
| A04 — Original document and artifact storage | A04.1–A04.13 | [ADR-20](adr/020-managed-artifact-storage.md) |
| A05 — Durable asynchronous execution | A05.1–A05.15 | [ADR-21](adr/021-postgresql-durable-execution.md) |
| A06 — External service adapter architecture | A06.1–A06.13 | [ADR-22](adr/022-external-service-adapters.md) |
| A07 — Conversion pipeline and document processing | A07.1–A07.15 | [ADR-23](adr/023-conversion-pipeline.md) |
| A08 — Verification and quality assurance | A08.1–A08.15 | [ADR-24](adr/024-verification-quality-and-invalidation.md) |
| A09 — Frontend integration and search | A09.1–A09.15 | [ADR-25](adr/025-frontend-integration-and-search.md) |
| A10 — Deployment architecture and infrastructure | A10.1–A10.15 | [ADR-26](adr/026-deployment-and-infrastructure.md) |

All 131 recommendations were approved in the architecture discussion. The register groups related decisions by concern; it does not invent fine-grained implementation contracts. Detailed rationale and consequences follow, and each ADR records its decision group.
### A01 — Overall architectural style

**Context and alternatives:** A departmental-scale workload, remote inference and a personal preparation workflow do not warrant distributed business ownership. Consider a tightly coupled monolith, modular monolith and microservices.

**Decision:**

- A01.1–A01.3: Adopt a modular monolith, one backend codebase with explicit domain module boundaries and shared consistency mechanisms. Keep API and independently running durable worker roles separate; initially deploy on one host.
- A01.4–A01.7: Bound and isolate workload resources, use explicit inter-module contracts and retain independent execution/deployment scalability where useful. Scale vertically and separate components only on measured demand. No default microservices, event-sourcing platform or distributed infrastructure.

**Consequences:** Shared persistence supports local atomic invariants; enforce module ownership rather than coupling business logic to transport or persistence. Independent runtime roles permit restarting or scaling execution without changing frontend behavior. A single host is a failure domain, addressed in A10 and W07.

### A02 — Backend application and runtime

**Context and alternatives:** Python-first maintainability, existing REST dependencies and the required mix of short interactive requests with durable, bounded background workloads favor a lightweight typed Python backend. Compare FastAPI with Django/DRF and Flask; avoid JVM-based recommendations based on unrelated maintainer assumptions.

**Decision:**

- A02.1–A02.3: Python/FastAPI; CPython 3.14 preferred, 3.13 qualified fallback, pin exact patch after dependency qualification. Use typed domain dataclasses, enums and Protocol boundaries pragmatically; Pydantic for boundary validation, not as a requirement for every domain object.
- A02.4–A02.6: Synchronous domain logic and persistence initially; use asynchronous I/O where helpful, with explicit isolation of blocking work. Uvicorn serves the API; a separate durable Python worker executes background work, never relying on request-lifetime background callbacks for persistence.
- A02.7: Domain-oriented package structure (conceptual): api, identity, document, artifact, conversion, content, verification, approval, delivery, history, operations, infrastructure, worker. One codebase, no excessive abstraction.
- A02.8–A02.10: uv with pyproject.toml and uv.lock, qualified reproducible offline wheelhouse or prebuilt artifacts. Candidate libraries include markdown-it-py, difflib, pypdf/PyMuPDF (licensing qualification), python-pptx and Pillow; HTTPX selected in A06. No local OCR or inference. Bound streaming and isolate expensive parsing. pytest and Ruff; qualify Pyright versus mypy and exact dependency versions.

**Consequences:** Simpler maintenance and deployment for the owner. I/O and CPU boundaries must be measured; synchronous persistence cannot block an asynchronous event loop. Exact runtime compatibility and dependency/license review remain acceptance gates.

### A03 — Metadata persistence and database

**Context and alternatives:** Compare SQLite, PostgreSQL and document databases. Concurrent jobs, durable state, owner-scoped references and multi-entity consistency favor a relational server database.

**Decision:**

- A03.1–A03.4: PostgreSQL, one database per environment, relational normalized core with selective versioned JSONB for non-authoritative provider metadata/configuration. Persist Markdown draft and full immutable revision snapshots as TEXT. Binary originals and assets use A04; do not store giant binary blobs or replace relational invariants with JSON.
- A03.5–A03.7: Use database constraints, owner-aware references and server-side authorization; evaluate row-level security in Phase 6, not as a substitute for ownership validation. Short READ COMMITTED transactions with explicit locks/optimistic versions/unique constraints as needed; no remote service calls in database transactions. Atomic admission, authoritative publication and receipt transitions according to DM09.
- A03.8–A03.9: SQLAlchemy 2.x ORM plus Core/explicit SQL where justified, Psycopg 3 synchronous initially. Session per unit of work, bounded pools; do not share sessions across concurrent requests/worker steps.
- A03.10–A03.11: Separate UUID identities and SHA-256 fingerprints, UTC persisted timestamps, reviewed Alembic migrations. Initial entity/table candidates are conceptual (not final schema): users, source identities, documents, artifacts/references, batches, conversion jobs/attempts/results, drafts/revisions, mappings, verification runs/results/findings/decisions, approval, delivery and history. Model actual consistency groups and supporting tables in detailed design.
- A03.12–A03.13: Coordinate logical database backups with artifact recovery manifests; evaluate physical backup/PITR if RPO/RTO cannot be demonstrated. Conventional measured indexes first, no default partitioning or read replicas. Search selection A09.

**Consequences:** Transactional invariants and searchable data share one authority; avoid long transactions and unbounded query/text costs. Database DDL, exact constraints, index choices, backup mechanism and version are not yet implementation contracts.

### A04 — Original document and artifact storage

**Context and alternatives:** Compare binary database storage, managed local filesystem and object storage. Local durable files satisfy the initial single-host deployment; WS storage is accessible only via authorized WS APIs, never direct S3 access.

**Decision:**

- A04.1–A04.3: Managed persistent Linux filesystem for binary artifacts, PostgreSQL for metadata and Markdown. Narrow storage interface for store/open/ranged reads/stat/delete/local materialization; opaque server-generated UUID-based relative keys, original filenames only as metadata. SHA-256 byte integrity and user-scoped duplicate lookup; no cross-user physical deduplication. Share immutable artifact references within the owner's document/revisions.
- A04.4–A04.6: Individual bounded streaming uploads with type/size/hash validation, capacity reservation, retry safety and independent batch outcomes. Verify actual byte fingerprint, not caller claims. Resumable uploads conditional on qualification. Stage on same filesystem; durable no-clobber publication and file/directory durability before metadata acceptance; reconcile orphan/missing files, no acknowledged reference to an unpublished file.
- A04.7–A04.9: Classify immutable original, conversion results and required mapping evidence as retained; preview/cache/staging regenerable or transient. Authorized read/range routes and lazy previews; no direct static access or user-supplied paths. Per-user and global quotas/reservations; 75% warning, 90% critical, admission protects existing work. Actual capacity not selected.
- A04.10–A04.11: Reference-aware garbage collection; atomic eligibility preventing new references, active operation/download/backup pins as applicable, logical disposal then recoverable physical cleanup. Protect uncertain delivery and previous accepted results during reconversion.
- A04.12–A04.13: Coordinated backup manifest pins referenced immutable files at the database recovery point; independent backup required. Separate logical persistent paths, not ephemeral container filesystem; future object storage only if justified.

**Consequences:** No distributed transaction between database and files; publication and cleanup recoverable across crashes. Measure capacity amplification, preview and transfer limits; avoid direct paths and cross-user correlation. W04/DM08 retention and disposal semantics apply.

### A05 — Durable asynchronous execution

**Context and alternatives:** Compare PostgreSQL-backed work queue, a qualified Python PostgreSQL job library (e.g. Procrastinate), Celery/broker, RQ/Redis and workflow engines. Workload is modest but external side effects demand durable business-level recovery.

**Decision:**

- A05.1–A05.3: Distinct bounded workload lanes (conversion, deterministic/AI verification, preview, delivery, cleanup, maintenance/reconciliation). Narrow PostgreSQL-backed Python worker implementation; evaluate Procrastinate only if it fits approved semantics. No separate broker initially; SKIP LOCKED candidate for queue claiming, not proof of invariants.
- A05.4–A05.6: Separate logical business job, physical attempt and durable internal work item (poll/retrieve/normalize, etc.). Continuation is not a new remote attempt. Atomically persist admission and work item before acknowledgment. Short claims with database-time leases, heartbeat, generation/fencing, stale-result rejection. Fencing is local, not remote idempotency.
- A05.7–A05.8: Fair scheduling across eligible employees (round-robin, FIFO among eligible work), atomic per-user/global/document capacity reservations; delayed retries do not block unrelated eligible work. Default one conversion and one delivery per employee, independently bounded. Local work slots distinct from persisted remote MinerU slots, WS transfers and storage; remote slot remains occupied through uncertainty until safe resolution.
- A05.9–A05.10: Indexed adaptive polling (illustrative 1–2s local discovery; separate remote polling); optional LISTEN/NOTIFY wakeup only, polling fallback authoritative. Failure-specific bounded backoff/jitter and rate-limit handling. Safe local retries versus remote attempts; ambiguous writes reconcile, no blind retry after lease expiry. Cooperative cancellation, separate logical and physical cancellation, linearized result acceptance.
- A05.11–A05.12: Domain-specific durable step handlers, not generic DAG orchestration. Load/validate context, bounded action, durable transition/continuation, release claim. One worker runtime with independent lane budgets/bounded pools and isolated unsafe/CPU-heavy subprocesses. Exact counts measured.
- A05.13–A05.15: Durable scheduled maintenance, coalescing missed scans and rechecking eligibility; sanitized per-owner status and meaningful progress, aggregate operational metrics, controlled intervention. Acceptance JT01–JT17.

**Consequences:** Strong recovery without extra broker operations; database claims and capacity contention require tests. Short transactions and persisted external intent required. No exactly-once guarantee for remote effects lacking sufficient provider contract.

### A06 — External service adapter architecture

**Context and alternatives:** Direct calls couple domain behavior to remote APIs; generic integration frameworks/microservices add cost. Four independently operated logical dependency services need distinct semantics and failures.

**Decision:**

- A06.1–A06.3: Pragmatic Ports and Adapters, thin typed interfaces per identity, conversion, AI and WS capability. Shared HTTPX transport, process-local reusable clients, independent connection budgets, explicit connect/read/write/pool limits plus operation deadlines, stream large objects. Per-request credentials; no cookie/header leakage across users.
- A06.4: Trusted enterprise identity mapping via stable employee identifier; provision a local profile on first authorized visit, no independent login page, fail closed without trusted identity. Background execution cannot depend on browser being open; detailed trust/session/revocation design Phase 6.
- A06.5: Remote MinerU submit/inspect/retrieve/cancel/reconcile capability contract as actually supported; normalize results, retain version/configuration/evidence, reject malformed/incomplete results. Async preferred if available; bounded sync path when required.
- A06.6: One AI adapter for shared endpoint with capability-scoped employee credentials, text and multimodal entitlement checked at admission/execution. No shared privileged fallback or substitution. Validate structured advisory results, preserve provenance, P0/manual remain usable without AI. OpenAI protocol compatibility unverified.
- A06.7: WS authorized APIs only, destination permissions, authorized source access, attachment and note creation, conflict handling, package verification and reconciliation. Freeze delivery; durable receipt for complete selected package, no ordinary overwrite, no reverse sync, no direct S3 or downstream deletion.
- A06.8–A06.10: Distinguish service and per-user credentials, resolve protected references at execution, no plaintext keys in job payloads, logs, exports or Git. Persist operation intent, IDs, fingerprint/idempotency support and last confirmed state. Classify invalid input, auth/permission, rate limit, unavailability, network ambiguity and invalid results; A05 owns retries, not overlapping automatic retries. Unknown remote mutation requires reconciliation.
- A06.11–A06.13: Independent dependency pools/budgets, graceful degradation and lightweight cooldown if needed; individual credential failure not global outage. Allowlisted deployment endpoints, validate redirects/provider download locations, verify trusted TLS, bounded response/archive sizes, reject arbitrary URLs, sanitized telemetry. Offline unit/contract/fault-injection and authorized real integration tests IT01–IT20.

**Consequences:** Adapter API names are logical capabilities, not verified intranet endpoint contracts. Actual auth, schemas, limits, cancellation/idempotency and lookup capabilities depend on benchmarks; detailed security in Phase 6.

### A07 — Conversion pipeline and document processing

**Context and alternatives:** MinerU is an external primary semantic conversion engine. Reliable technical/bilingual preparation requires evidence and structural acceptance, not simply generated Markdown. Compare multiple engines/local OCR/mandatory AI reconstruction, and whole versus chunked conversion.

**Decision:**

- A07.1–A07.2: MinerU only primary semantic engine initially; a2md owns preparation, scheduling, retrieval, validation, normalization, evidence and review. Immutable originals, source identity, 200 MB/1,000 page targets, actual type/readability/integrity, owner and capacity validation; background expensive inspection. Separate import success from conversion success. Password-protected input initially requires an authorized unlocked copy; never persist decryption passwords or repair authoritative source.
- A07.3–A07.4: Native PDF/images; qualified native PPTX (or PPT if supported) first, PDF normalization fallback when fidelity/mapping warrant. Controlled image normalization where needed, no Word/Excel expansion. LibreOffice conditional candidate; qualify Chinese fonts, formulae, diagrams and rendered slide fidelity. Convert visible slides in order; exclude speaker notes/hidden slides by default (indicate detectable exclusions), static animation representation, no embedded audio/video transcription; disclose omissions. Preserve original bytes and derivative lineage.
- A07.5–A07.6: Whole document first; chunk only if benchmark requires, deterministic merge, explicit page coverage and no silent truncation. Durable prepare → submit → wait → retrieve → validate → normalize → commit stages, safe checkpoints, independent local/remote slot budgets, reuse retained raw result after local failure rather than re-convert.
- A07.7–A07.8: Centrally managed versioned conversion profiles, initially one qualified default; fast/high-fidelity profiles only if evidence. Freeze effective settings. Version-aware normalization of provider result to canonical Markdown, asset/source manifests, mappings, diagnostics and provenance. Retain needed raw Markdown, structured evidence and separately registered assets until lifecycle cleanup; discard staging archives when safe; reject unqualified schema versions.
- A07.9–A07.10: Fidelity-first normalization: UTF-8, line endings, managed asset references, meaning-preserving structure and safe rendering; no translation, summarization, invented missing content, automatic numeric correction or mandatory LLM reconstruction. Preserve tables, figures, captions, formulae, charts and visual evidence, qualified structured markup or image fallback with diagnostics; required references resolve.
- A07.11–A07.12: Canonical source coordinates include dimensions, rotation and normalization lineage (slide → PDF page). Page/slide locator, preferred block/region, finer cell/span only if reliable; explicitly unmapped. Independent authorized lazy preview, bounded cache, review availability visible; preview failure alone does not invalidate valid conversion, but missing evidence not verified.
- A07.13–A07.15: Accept structurally complete readable results with or without explicit nonblocking quality diagnostics; reject incomplete/missing required assets, malformed packages or unexplained gaps. Blank pages and disclosed scope exclusions distinguished from failures. Retry logical job via new attempt when required; reconvert candidate/new job, preserve edits/checkpoints/history, explicitly adopt and revalidate. Bound transfer/decoding/archive expansion/path handling, isolated normalization, no macro execution/arbitrary fetching, independent workload and temporary reservations; qualify processing amplification. CT01–CT22.

**Consequences:** Native format/geometry fidelity and service result schema are evidence gates, not assumptions from public product docs. Conversion acceptance never implies semantic accuracy. Preview and conversion share evidence but have independent outcomes.

### A08 — Verification and quality assurance

**Context and alternatives:** Conversion success, verification, review and personal approval are independent. Compare provider confidence only, deterministic-only, AI-only, layered verification and human review. Preserve DM05–DM07; R05 requires correct dependency-aware reuse, not full invalidation or Markdown-line-only heuristics.

**Decision:**

- A08.1–A08.3: P0 deterministic local checks, P1 text-model semantic inspection, P2 authorized visual inspection, independent human review. P1/P2 optional and not mandatory sequential stages. Lightweight Python typed rule registry; completeness, Markdown, asset, table, numeric/text comparisons when suitable independently available source evidence, mapping and provider diagnostics. Stable rule ID/version, applicability, evidence, dependencies, severity and level; versioned config, never retroactively mutate history.
- A08.4–A08.5: Durable jobs bound to committed immutable revision; concurrent editing permitted, only compatible results can apply to newer content. Primary semantic block identity, document/section and reliable cell/span scopes, not line numbers.
- A08.6–A08.7: Targeted text or visual evidence/context, structured responses validated against known evidence/scope; record prompt/model/config/input provenance, untrusted document content not instructions, no automatic corrections. Text alone cannot prove visual fidelity; no invented confidence or geometry. Employee-specific entitlement and credential enforced, no privileged fallback.
- A08.8–A08.9: Persistent evidence-linked finding ID, rule/version, level, revision, scope, severity (high/medium/low/info independent of confidence), observed content, optional correction, validity and human disposition history. Applicable check coverage: passed, finding, unassessed, stale, not applicable, execution failed. No fabricated overall accuracy score.
- A08.10–A08.11 (R05): Dependency-aware result-level invalidation, not blanket document or edited-line invalidation. Persist dependency descriptors/fingerprints for logical content/version, structure/context, source mapping/evidence, artifacts and rule/config. Compare deterministic parsed structure/logical IDs/fingerprints; retain a prior result only if all dependencies compatible, new content unassessed, removed scope retired, moved/changed context invalidates dependent checks; map/rule change invalidates applicable evidence. Conservative section/document fallback on ambiguous identity/dependency; avoid false reuse. No general semantic dependency graph or ML change detector.
- A08.12: Lightweight debounced local checks/change detection, durable P0 at initial result/checkpoints/request; deeper P1/P2 explicitly requested, targeted reinspection expands dependencies safely or full inspection on request. No AI invocation per keystroke.
- A08.13–A08.14: Human confirm/correct/accept/dismiss/reopen decisions preserved; editing marks affected evidence stale, new inspection needed to claim verified resolution, carry forward decisions only where still valid. Review completion independent of coverage, personal approval revision/quality-bound, reconfirm materially changed findings, approved soft gate; no AI/bulk approval or implicit approval on delivery.
- A08.15: Independent resource budgets, bounded scope and response sizes, deadlines, cancellation/recovery through A05, safe retry/reconcile including uncertain token consumption, sanitized logs. No separate verification service/agent runtime/vector infrastructure. QT01–QT24.

**Consequences:** R05 is architecturally specified, not implemented. Rule-specific dependencies must be tested, including change races and conservative fallback. P0 and manual workflow remain available despite model outage or restricted entitlement; automated checks do not prove correctness.

### A09 — Frontend integration and search

**Context and alternatives:** Immutable accepted V0.9.0 (9.7/10, 69/69 deterministic, 40/40 browser suites and 25/25 matched pairs) is a visual/interaction baseline, not a production persistence model. Compare incremental refactor versus framework rewrites, polling versus SSE/WebSockets, PostgreSQL search versus standalone search or vector engine.

**Decision:**

- A09.1–A09.2: Keep buildless HTML/CSS/JavaScript initially with incremental explicit modules and feature/API boundaries, preserve visual components and CSS, lightweight type documentation/checks. Minimal build process only if qualified editor/rendering dependency requires; no React/Vue/Svelte rewrite. V0.9.0 tag and Pages unaffected.
- A09.3–A09.4: Backend authoritative for identity-linked documents, drafts/revisions, operations, review/approval, preferences, organization/history; WS after handover. Browser presentation state, transient cache/unsaved editor only. Same-origin native HTTP API client with versioned REST (/api/v1 conceptual), structured errors/auth handling/cancel/deadlines/correlation/safe retry. No browser direct remote service calls; detailed contracts Phase 5.
- A09.5: Adaptive consolidated polling when active, illustrative 2–3s visible interval to qualify 5s freshness; no active jobs suspend, hidden backoff, immediate refresh on return, stale indication on failure. Browser closure does not cancel job. SSE conditional, no WebSockets initially.
- A09.6–A09.7: Immediate responsive editing, debounced asynchronous saves, expected version/serialize or coalesce safely, distinguish acknowledged/unsaved/conflict and reject stale response overwrites. Flush pending edits before immutable verification/approval/delivery checkpoint. Cross-tab/device optimistic conflicts preserve local input; explicit resolution, no last-write-wins or collaboration engine. Existing editor first; CodeMirror conditional on qualified need.
- A09.8 (R04): Revision history reader, compare arbitrary revisions and applicable draft/initial output/candidate per DM05, conventional bounded text/inline/structural diff and side-by-side/unified view; restore as new revision, provenance, historical quality. Visual diff separate from authoritative R05.
- A09.9: Authorized source range retrieval, lazy render/thumbnail caches, visible neighboring pages, release resources, real overlay geometry. PDF.js candidate for precise coordination, native browser fallback when appropriate; qualified slide preview. No full 200 MB decode/load by default.
- A09.10–A09.12: Retain library search: whitespace terms AND across metadata/current saved Markdown, filters, tags/collections, stable sorts. History metadata search separate, no general historical body/binary/WS corpus or semantic retrieval. PostgreSQL-native literal queries and qualified indexes (pg_trgm candidate; short patterns may need fallback), Unicode-aware NFC, case-insensitive English and Chinese substring, literal punctuation/technical identifiers. No arbitrary regex/wildcard interpretation. FTS/segmentation only if evidence; no Elasticsearch/vector service.
- A09.13: Server-side pagination/light list payloads, on-demand content, debounced and superseded searches, all results/counts/suggestions and bulk operations strictly owner-scoped. Derived indexes rebuildable, current saved content searchable, explicit bounded selection and server revalidation; no hidden expansion after confirmation.
- A09.14: Server personal preferences, device-local presentation only; no sensitive persistent browser payload by default or offline editing commitment. Identity change clears old cache/in-flight presentation; unsaved input not misattributed. No automatic a2md-workspace-v3 prototype migration or trust in mock approval/receipt, optional separately designed explicit user-authored Markdown import without simulated evidence. Remove production prototype tools, replace mock WS, browser full-replacement backup/clear with authorized user export/lifecycle and operator backup.
- A09.15: Safe Markdown/HTML rendering, no arbitrary external resources, authorized binary routes, secrets not in JS, server auth independent of UI. W06 targets, Chrome/Edge Windows and macOS primary; preserve old accepted screenshots, adapt automated suites and real integration tests. FT01–FT26.

**Consequences:** Incremental evolution preserves accepted UI while PostgreSQL owns state and search. Editor/rendering versions, timing and bilingual query performance require data-driven qualification. Windows still unverified. Release artifacts and Pages pin must not change.

### A10 — Deployment architecture and infrastructure

**Context and alternatives:** W01–W07 workload and RPO/RTO/availability objectives; no existing permitted independent backup infrastructure. Compare native services, Compose, Kubernetes, multi-host. External MinerU and AI compute do not run on a2md host.

**Decision:**

- A10.1–A10.3: Single-host Docker Engine/Compose on qualified supported Linux LTS, Ubuntu Server LTS preferred subject to IT. One immutable application image for separate API, durable worker, scheduled maintenance/one-shot migration roles; gateway and PostgreSQL images. No runtime public internet dependency; no local GPU mandate.
- A10.4–A10.5: Nginx initial same-origin HTTPS/static/API gateway or approved corporate equivalent; correct 200 MB transfer + multipart overhead, streaming/timeouts, restricted operational routes. Do not expose internal database/worker/API ports or artifact directories to employees. Independent dev/stage/prod DB, artifacts, secrets, config, logs and WS sandbox; testing can share hardware only with isolation, no prod/dev authoritative sharing.
- A10.6–A10.7: Offline qualified prebuilt immutable container image release bundle, pinned dependency inventory and checksums, versioned sanitized templates, migration notes, approved import/integrity checks; no credentials or confidential data in public build/repo. Persistent host-mounted paths logically separate database, artifacts, staging, bounded logs, releases, config and transient backup staging. No primary-host backup as independent recovery copy.
- A10.8–A10.9: Production CPU/RAM/storage/concurrency remain benchmark dependent. T14 testing reference (see W05), not production selection. Calculate daily import × actual average size × residence × measured amplification plus archive/Trash/temp/database/OS/headroom/backup. E.g. 500 × 50 MB × 30 = 750 GB of original bytes before early handover and overhead, illustrative not measured/conversions != imports. Admission reservations and 75/90 thresholds; separate lane budgets, bounded subprocess/transfer/memory/temporary storage; measure 5/10/20 active users.
- A10.10: 99.5% application availability objective, no HA mandate (3h36m per 30 days if continuous window; exact measurement protocol pending). Restart policies, readiness/liveness distinct from dependency health, graceful stop, host boot/recover durable acknowledged records, lease/reconciliation. No restart loop on independent dependency outage. Test T14 power/sleep/network stability.
- A10.11: Independent backup destination required before production, preferably dedicated server/NAS, not primary SSD. W07 4h disaster RPO/RTO, 14-day retention, coordinated manifest/DB consistency and automated integrity, measure completed recovery point recency not merely start frequency. Demonstrated restoration and reconciliation (deleted/delivered/uncertain operations) before resume; replacement host availability part of RTO.
- A10.12–A10.13: Versioned sanitized config templates, local protected actual config and credential resolution, no secret in image/repo/logs. Initial structured logs, restricted status and exportable metrics, backup health/storage/queue/dependency alerts via approved channels; Prometheus/Grafana/enterprise monitoring optional only if justified. Security specifics Phase 6.
- A10.14–A10.15: GitHub authoritative, Gitee one-way mirror, Pages pinned. Versioned qualified artifacts promoted through staging and owner authorization; verified recovery point and reviewed explicit migrations before upgrades, previous images and schema-aware rollback/recovery (not naive image downgrade). Vertical scale first then selectively move DB/worker/storage based on measured triggers; no K8s/HA/distributed services until new evidence. DT01–DT25.

**Consequences:** Single host no automatic failover; disaster RTO and availability are distinct. No production deployment until independent backups and recovery demonstrated, service and performance qualification passed, and detailed security/implementation scope approved. Runtime/image versions, final paths and precise hardware unselected.

## 3. Accepted stack and qualification gates

| Layer | Accepted direction |
|---|---|
| Runtime | Python (3.14 preferred/3.13 fallback subject to qualification), FastAPI/Uvicorn, uv lock |
| Persistence | PostgreSQL; SQLAlchemy 2.x/Psycopg 3/Alembic; managed filesystem |
| Execution | PostgreSQL-backed durable workers, no standalone broker initially |
| External services | HTTPX typed service adapters, authorized intranet services |
| Conversion | MinerU primary; qualified native and fallback routes |
| Verification | P0 registry, optional authorized P1/P2 and manual review; R04/R05 |
| Frontend/search | Incremental existing HTML/CSS/JS, same-origin REST, PostgreSQL-native search |
| Deployment | Linux stable/LTS, Docker Engine/Compose, Nginx or corporate gateway |
| Recovery | Coordinated DB/artifact backup to separate failure domain, measured recovery |

Deferred, not required now: independent broker, microservices, Kubernetes, dedicated search/vector service, collaborative editing, moving to another frontend framework, local OCR/model inference, automatic HA.

| Gate | Evidence required |
|---|---|
| MinerU | [Published benchmark protocol](mineru-service-capability-and-performance-benchmark.md), actual deployed version, formats, result schema, limits, fidelity/cancellation/reconciliation, shared service throughput; no results incorporated |
| WS | [Published benchmark protocol](ws-service-capability-and-integration-benchmark.md), authorized API/credential contract, note/attachment fidelity, required package verification, idempotency/reconciliation; no results incorporated |
| AI | Real endpoint protocol, ownership/privileges, revocation and quota behavior, structured result fidelity, scope budgets, model accuracy by evidence |
| Runtime | OS and runtime versions; offline images, dependency/ABI/license qualification, PowerPoint normalization/rendering and PDF/editor candidates |
| Performance | W06 typical healthy-intranet objectives: 3s initial, 500ms navigation/search, 1s Markdown open, 2s first source page, 500ms save acknowledgment, p95 lightweight API 500ms, 5s status freshness; 5/10/20 users; large cases separately |
| Capacity | W02 planning 100–500 conversions/day, 10–50 MB typical, 200 MB/1,000 pages target, 100-file batch; measure imports/residence/artifact amplification/quotas, exact CPU/RAM/disk/pool/worker counts unset; T14 testing reference per W05, no production size claim |
| Search/render | Chinese/English/mixed short queries, realistic content/retention, large-page lazy viewing, cross-tab save, Windows Chrome/Edge; secondary browsers and actual screen-reader checks deferred |
| Backup | Independent storage not yet provisioned; 4h RPO, 4h RTO, 14-day retention; demonstrate coordinated restore to replacement environment and deletion/delivery reconciliation before production |
| Security | Phase 6 trusted identity, delegation, secrets, revocation, data access/logs/backup, endpoint trust, isolation and threat model |
| Scope | Phase 5 API/frontend contract; subsequent security/reliability and implementation roadmap; owner-approved implementation milestone before coding |

## 4. Architectural acceptance catalog

These scenarios extend, do not replace, Phase 3 invariants and XT acceptance, W06/W07 objectives and V0.9 regression fixtures. Use synthetic non-confidential data for public tests; actual internal services require authorized test scopes. Record measured results, exclusions and failures separately. Acceptance gates are not waived by successful unit tests. 148 scenario IDs below are planned, not passed.

### A04 — ST acceptance scenarios

| ID | Scenario / expected property |
|---|---|
| ST01 | Large source upload |
| ST02 | 100-file batch |
| ST03 | interrupted upload |
| ST04 | crash before DB publication |
| ST05 | fingerprint integrity |
| ST06 | cross-user isolation |
| ST07 | unsafe path/archive expansion |
| ST08 | storage pressure |
| ST09 | shared retained references |
| ST10 | failed reconversion |
| ST11 | uncertain delivery protection |
| ST12 | cleanup retry |
| ST13 | coordinated restore |
| ST14 | measured storage/transfer amplification |

### A05 — JT acceptance scenarios

| ID | Scenario / expected property |
|---|---|
| JT01 | API restart with acknowledged work |
| JT02 | worker crash after claim |
| JT03 | competing claims |
| JT04 | stale worker fencing |
| JT05 | uncertain MinerU submission |
| JT06 | uncertain WS mutation |
| JT07 | fairness across employees |
| JT08 | atomic concurrent capacity admission |
| JT09 | cancel with unresolved remote work |
| JT10 | bounded safe retry |
| JT11 | failure does not block other eligible work |
| JT12 | cleanup resume |
| JT13 | MinerU outage does not block WS/editing |
| JT14 | DB unavailable prevents uncontrolled new side effects |
| JT15 | backup restore reconciliation |
| JT16 | idle overhead |
| JT17 | batch processing and editing performance |

### A06 — IT acceptance scenarios

| ID | Scenario / expected property |
|---|---|
| IT01 | Correct identity resolution |
| IT02 | reject untrusted identity claims |
| IT03 | isolate employee credentials |
| IT04 | standard text model invocation |
| IT05 | multimodal privilege enforcement |
| IT06 | credential revocation during queued execution |
| IT07 | MinerU submit/status/normalization |
| IT08 | uncertain MinerU submission recovery |
| IT09 | bounded 200 MB transfer |
| IT10 | authorized WS retrieval |
| IT11 | complete WS package verification |
| IT12 | ambiguous WS creation without silent duplicate |
| IT13 | WS permission/conflict handling |
| IT14 | rate-limit bounded retry |
| IT15 | malformed or oversized responses |
| IT16 | independent service outage degradation |
| IT17 | unauthorized destinations rejected |
| IT18 | credentials/content redacted |
| IT19 | deterministic offline contract tests |
| IT20 | concurrent connection/resource isolation |

### A07 — CT acceptance scenarios

| ID | Scenario / expected property |
|---|---|
| CT01 | Valid PDF coverage |
| CT02 | scanned PDF OCR |
| CT03 | bilingual technical document |
| CT04 | qualified native PPTX or normalization |
| CT05 | legacy PPT qualified route |
| CT06 | images including rotation |
| CT07 | corrupt/encrypted/unsupported input rejected |
| CT08 | qualified 200 MB source |
| CT09 | qualified 1,000 pages/slides |
| CT10 | durable 100-file batch |
| CT11 | technical tables/formulas/diagrams |
| CT12 | asset registration/reference |
| CT13 | mapping through rotation/normalization |
| CT14 | recover interrupted retrieval |
| CT15 | normalization failure without needless reconversion |
| CT16 | detect missing pages/incomplete packages |
| CT17 | reject unsafe result archives |
| CT18 | preserve revisions during reconversion |
| CT19 | independent preview |
| CT20 | editing responsive during processing |
| CT21 | reproducible profile/provenance |
| CT22 | measure CPU/RAM/storage amplification |

### A08 — QT acceptance scenarios

| ID | Scenario / expected property |
|---|---|
| QT01 | Malformed Markdown and broken assets |
| QT02 | numeric discrepancy with suitable evidence |
| QT03 | unavailable/unreliable evidence |
| QT04 | P0 without AI credentials |
| QT05 | authorized P1 |
| QT06 | authorized P2 |
| QT07 | reject unauthorized VLM |
| QT08 | validate malformed model output |
| QT09 | revision-bound verification during editing |
| QT10 | passed vs unassessed |
| QT11 | block change retains unrelated compatible checks |
| QT12 | cell change invalidates dependent checks |
| QT13 | added/deleted blocks update coverage |
| QT14 | section restructure invalidates context checks |
| QT15 | mapping changes |
| QT16 | rule configuration changes |
| QT17 | ambiguous identity conservative fallback |
| QT18 | interrupted verification recovery |
| QT19 | partial/full reinspection |
| QT20 | preserve historical findings/decisions |
| QT21 | renewed approval after material quality change |
| QT22 | AI outage preserves manual review/edit |
| QT23 | interactive performance |
| QT24 | no automatic semantic correction/AI approval |

### A09 — FT acceptance scenarios

| ID | Scenario / expected property |
|---|---|
| FT01 | Preserve appearance/navigation |
| FT02 | correct identity initialization |
| FT03 | reconstruct workspace from backend |
| FT04 | real single/batch import |
| FT05 | status recovery after reload |
| FT06 | continue conversion after close |
| FT07 | responsive editing/acknowledged save |
| FT08 | retain unsaved edits during network failure |
| FT09 | cross-tab conflict |
| FT10 | revision history/comparison |
| FT11 | restore as new revision |
| FT12 | accurate highlighting |
| FT13 | lazy large source rendering |
| FT14 | findings navigation and stale status |
| FT15 | revision-bound approval/real WS delivery |
| FT16 | metadata/current Markdown search |
| FT17 | Chinese/English/mixed search |
| FT18 | short Chinese terms and technical identifiers |
| FT19 | filters and stable pagination |
| FT20 | bulk eligibility |
| FT21 | search counts/cache isolation |
| FT22 | safe Markdown rendering |
| FT23 | server preferences across devices |
| FT24 | Chrome/Edge on Windows/macOS |
| FT25 | responsiveness targets |
| FT26 | preserve V0.9.0 release/Pages |

### A10 — DT acceptance scenarios

| ID | Scenario / expected property |
|---|---|
| DT01 | Reproducible qualified Linux deploy |
| DT02 | no public internet startup |
| DT03 | offline artifact integrity |
| DT04 | environment separation |
| DT05 | authorized HTTPS ingress |
| DT06 | internal ports not exposed |
| DT07 | persistence across replacement/reboot |
| DT08 | graceful shutdown active work |
| DT09 | worker crash recovery |
| DT10 | external outage degradation |
| DT11 | 200 MB gateway transfer |
| DT12 | 100-file batch |
| DT13 | 5/10/20 users |
| DT14 | measured CPU/RAM/network/storage |
| DT15 | warning/admission safeguards |
| DT16 | temp cleanup |
| DT17 | independent coordinated backup |
| DT18 | verify RPO |
| DT19 | verify RTO |
| DT20 | restoration reconciliation |
| DT21 | restricted ops/sanitized logs |
| DT22 | controlled upgrade/migration |
| DT23 | qualified rollback/recovery |
| DT24 | extended unattended operation |
| DT25 | preserve release and Pages |

## 5. Next phase

Phase 5 — Backend API Contracts and Frontend Integration Design. Establish contract principles, API resource boundaries/ownership, versioning, errors, authorization, idempotency/concurrency, pagination and status semantics; subsequently specify each workflow with concrete request/response shapes and acceptance tests. Phase 6 addresses security and operational hardening in detail. No coding, release tag change, prototype deployment change, or production rollout is authorized by this architecture baseline alone.

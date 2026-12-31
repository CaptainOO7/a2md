# a2md V1.0 — Deployment, Workload and Operational Requirements

**Status:** W01–W07 owner-approved in design discussion; quantitative benchmark-dependent values remain open.  
**Scope:** Phase 2 requirements baseline; not implementation authorization.  
**References:** [Phase 1 requirements](requirements-and-architectural-principles.md), [ADR-004 and W04 amendment](adr/004-authoritative-document-storage.md), [MinerU benchmark handoff](mineru-service-capability-and-performance-benchmark.md).

## 1. W01 — Users and usage patterns

| ID | Approved input |
|---|---|
| W01.1 | Approximately 100 eligible employees |
| W01.2 | Controlled pilot before wider rollout |
| W01.3 | Approximately 10% expected regular usage (about 10 employees) |
| W01.4 | Mixed individual conversion, frequent technical preparation and batch ingestion |

Regular users are not necessarily daily or concurrent users. The application is centrally deployed, but user workspaces, content and histories remain private and independent (D02/D03/D06). Avoid infrastructure complexity unsupported by actual demand.

## 2. W02 — Document workload

| ID | Approved planning input |
|---|---|
| W02.1 | Typical source size 10–50 MB |
| W02.2 | Target maximum 200 MB per source file |
| W02.3 | Typical 20–100 pages/slides |
| W02.4 | Target maximum 1,000 pages/slides |
| W02.5 | Maximum expected batch 100 files |
| W02.6 | Mostly technical content with tables and diagrams |
| W02.7 | Chinese, English and mixed-language documents |
| W02.8 | Estimated 100–500 conversions/day across users |

PDF, PPT/PPTX and image support is a product requirement; the deployed MinerU format, size and page-count limits must be verified. Separate upload acceptance from successful conversion with complete outputs. Test representative scanned documents, technical tables, formulae, diagrams and reading order.

Derived planning envelopes (decimal MB/GB, not measured demand):

- 1–25 GB/day original source volume if 100–500 typical files are imported daily.
- 2,000–50,000 pages/slides/day from the typical range; document complexity also matters.
- 1–5 GB typical 100-file batch; theoretical maximum 20 GB of originals if every file is 200 MB.
- Nominal illustrative scenario: 300 documents × 60 pages = 18,000 pages/day.

Do not assume every extreme can be sustained simultaneously, or that conversion counts equal imports. Validate actual distributions in pilot use.

## 3. W03 — Concurrency and scheduling

| ID | Approved policy |
|---|---|
| W03.1 | Existing MinerU is shared with other applications, predominantly used by a2md; no exclusive capacity assumption |
| W03.2 | Determine service version/backend, resources and limits through internal discovery/benchmarking |
| W03.3 | Initially at most one running conversion per employee, configurable if evidence justifies it |
| W03.4 | Fair scheduling across employees |
| W03.5 | Queued background conversions continue outside working hours when service is available |
| W03.6 | Global conversion concurrency determined from measured safe capacity, not fixed now |
| W03.7 | Allow another batch to be submitted while one is processing; append to the user's queue |

Separate application-user concurrency, file-transfer concurrency and MinerU execution concurrency. Preserve sequential per-user batch semantics by default; allow independent users to occupy available slots. A failed document does not block other eligible documents. Jobs and user-visible states survive restarts, with safe retry/cancellation/reconciliation according to actual provider capabilities. No exposure of other users' queue contents.

The [benchmark plan](mineru-service-capability-and-performance-benchmark.md) covers B01–B11. It is not a benchmark result. Shared-service load testing requires service-owner authorization and must not disrupt other consumers. Test fair scheduling in a2md separately from direct MinerU performance.

## 4. W04 — Working storage capacity and retention

A2md is a durable preparation workspace, not a permanent repository. WS owns delivered knowledge. W04 explicitly amends the previously approved D04.2 retention rule; source immutability during preparation, independent ownership, user isolation and confirmed handover rules remain unchanged.

| ID | Approved policy |
|---|---|
| W04.1 | Normal preparation window: 30 days |
| W04.2 | Remind inactive users and expire unfinished documents under the staged policy below |
| W04.3 | Configurable per-user quotas with global capacity protection |
| W04.4 | Automatic Trash expiration |
| W04.5 | Long-term lightweight processing/delivery history with user-controlled history deletion |
| W04.6 | Automatically clean abandoned incomplete uploads and temporary files |
| W04.7 | Finalize capacity and quotas after benchmark and infrastructure discovery |
| W04.8 | Inactivity measured from last meaningful preparation activity |
| W04.9 | Seven-day grace period after inactivity reminder |
| W04.10 | Trash retained for 30 days, with final warning seven days before permanent deletion |
| W04.11 | Explicitly archived documents exempt from automatic inactivity expiration, still subject to quotas |

### 4.1 Lifecycle and deletion safeguards

Default timeline from last meaningful activity for a non-archived unfinished document:

| Time | Action |
|---|---|
| Day 0–30 | Normal preparation |
| Day 30 | In-app inactivity reminder, with notice of impending expiration and actions to resume, extend or delete |
| Day 37 | If no meaningful activity/extension, automatically move to Trash |
| Day 60 | Final reminder seven days before permanent deletion |
| Day 67 | Permanently delete eligible preparation data |

For other Trash entries apply 30 days from entry into Trash and a seven-day prior warning. Restore renews the inactivity window. Meaningful activity includes import, starting/retrying conversion, editing, verification decisions, approval and explicit extension; merely viewing or polling status does not renew it. The absolute age may be shown as a non-destructive reminder even for actively prepared files. In-app notifications are the V1.0 baseline; external messaging is optional. Never auto-expire archived documents solely for inactivity. Never delete data protected by an active conversion/delivery or incomplete/uncertain WS handover; resume the eligible cleanup process only when safe. Exact state transitions, timing, and race protections belong to detailed domain design.

Successful delivery and local cleanup are independent. Verify the WS document, required assets, original attachment when selected (default on, explicit Markdown-only permitted per approved DM08.3), and durable delivery record before cleanup. Confirm any required extracted image links/assets are accessible in WS before removing local copies. On partial or uncertain delivery preserve preparation data and reconcile. On cleanup failure retry cleanup independently, without redelivery. Local disposal never deletes delivered WS assets. Historical records do not retain full document content after handover; explicit history deletion removes duplicate lookup history accordingly, not WS assets.

### 4.2 Capacity model

Working capacity = daily imports × average original size × average preparation duration × retained-storage amplification. This is a steady-state estimate, not an upper bound: archived and never-completed work, Trash, active upload/processing spools, conversion artifacts, Markdown revisions, backups and operating reserves all affect actual capacity.

For illustration only, at 30 MB/file and 2× amplification:

| Imports/day | Average residence | Estimated working storage |
|---:|---:|---:|
| 100 | 3 days | 18 GB |
| 300 | 7 days | 126 GB |
| 500 | 14 days | 420 GB |
| 500 | 30 days | 900 GB |

B10 will measure artifact amplification; actual residence and archive/Trash behavior require pilot evidence. The one-month normal window is not necessarily the mean or a hard maximum. Quotas must account for originals, retained artifacts and working reservations, with safe admission of new uploads and protection of acknowledged work. Do not silently delete active/archived content to free space. Numerical quotas, reservation policy, temporary retention and working disk sizing remain unselected.

## 5. W05 — Deployment environment and compute

| ID | Approved policy / input |
|---|---|
| W05.1 | Reuse suitable enterprise infrastructure where available |
| W05.2 | Exact production CPU, RAM and storage requirements deferred pending benchmarks and capacity assessment |
| W05.3 | Linux preferred |
| W05.4 | Containers preferred where supported; no runtime/orchestrator chosen |
| W05.5 | Reuse authorized existing storage/database infrastructure where appropriate; WS via APIs only |
| W05.6 | Initial single-host application deployment; independent logical components; separation if justified |
| W05.7 | Logically isolate development, staging/UAT and production data, credentials, jobs and configurations |
| W05.8 | Approved mechanism for supplying dependencies and artifacts into the isolated intranet is required |

**Confirmed testing reference:** Lenovo ThinkPad T14, Intel Core i5-10310U, 32 GB RAM, 512 GB SSD nominal capacity. Usable disk capacity, OS, actual performance and production sizing are unverified. Application host is not the MinerU or AI inference host. No dedicated GPU requirement is established. Prior 4–8 vCPU / 8–16 GB initial suggestions are hypotheses, not selected production resources. Production backup storage is a separate requirement (W07).

No public internet dependency during normal operation; existing identity API, MinerU, shared AI endpoint and WS are internal dependencies. Validate permitted distribution of software updates, security patches and artifacts before production. Independent application lifecycle and the immutable V0.9.0 demonstration remain unchanged.

## 6. W06 — Performance and availability

| ID | Approved objective |
|---|---|
| W06.1 | Validate interactive performance targets below |
| W06.2 | Load scenarios: 5 normal, 10 peak, 20 headroom concurrent active application users |
| W06.3 | Keep interactive operations responsive during conversion/delivery |
| W06.4 | Finalize conversion throughput, latency, queue/concurrency, retry/timeout targets after benchmarking |
| W06.5 | Graceful degradation when dependencies fail |
| W06.6 | Initial production application availability objective 99.5%, not contractual SLA |
| W06.7 | Normally operate 24/7 including background jobs |
| W06.8 | No automatic HA failover mandate for V1.0 |

### 6.1 Interactive acceptance targets

| Operation | Target |
|---|---|
| Initial workspace loading | Within 3 s |
| Page navigation | Within 500 ms |
| Document library search | Within 500 ms |
| Open existing Markdown | Within 1 s |
| Display first source page | Within 2 s |
| Markdown editing | No perceptible input lag |
| Markdown save acknowledgment | Within 500 ms |
| Lightweight backend API | p95 ≤ 500 ms |
| Job status freshness | Within 5 s of observable state change |

Targets apply to healthy intranet, typical documents, established user sessions and normal workload envelope; lightweight API excludes large binary transfers, converter/AI and downstream operations. Define measurement boundaries, workload mix, corpus and percentile protocol before acceptance testing. Large documents should use incremental/lazy rendering and transfers so UI remains usable; test max-size/page cases separately. The 5/10/20 load scenarios are application-user levels, not MinerU concurrency. Workload includes browse/search, upload, review/edit, conversion submission and delivery. Measure application-host utilization and storage in pilot/integration tests. Results are not yet measured.

### 6.2 Dependency failure behavior

| Dependency / fault | Required behavior |
|---|---|
| MinerU unavailable | Preserve queued and recoverable jobs; maintain editing and management |
| Internal AI unavailable | AI assistance unavailable; manual review continues |
| WS unavailable | Preserve preparation data, reconcile and retry |
| Enterprise identity unavailable | Fail closed for unverified sessions; preserve data/jobs |
| Application restart | Recover acknowledged state and durable jobs without data loss |
| Low free storage | Reject unsafe new work, preserve existing work |
| Network interruption | Recover or reconcile interrupted operations |

99.5% measured over a 30-day continuous window corresponds to 3 h 36 min of downtime; report planned maintenance and dependency impact separately. Precise availability measurement window, probes and downtime counting rules remain to be defined. Disaster recovery RTO is distinct from availability; a single disaster may exceed a month's availability allowance. Use benchmark evidence for conversion targets (2,000/18,000/50,000 pages/day scenarios with 8/24-hour windows, capacity headroom and competing workloads).

## 7. W07 — Backup, disaster recovery and operational management

| ID | Approved policy |
|---|---|
| W07.1 | Routine restarts preserve all acknowledged working data |
| W07.2 | Backups independent of primary application host/SSD |
| W07.3 | Disaster recovery RPO target 4 hours |
| W07.4 | Disaster recovery RTO target 4 hours |
| W07.5 | Backup retention 14 days |
| W07.6 | Automated backups and integrity verification mandatory |
| W07.7 | Restoration exercise mandatory before production; periodically thereafter |
| W07.8 | Lightweight admin monitoring and configurable alerts |
| W07.9 | Reconcile jobs, deletions and remote WS delivery records before resuming execution after restore |
| W07.10 | Automatic failover and cross-site disaster recovery deferred |

**Confirmed environmental constraint:** No existing permitted independent backup infrastructure/network storage is available to a2md. Arrange independent backup storage before production deployment. A backup on the primary SSD is insufficient. Production readiness is blocked until independent storage and a successful restoration exercise are demonstrated.

### 7.1 Backup scope and recovery

Protect consistent metadata, originals, working Markdown/revisions, source mapping/verification/approval records, durable conversion and delivery records, preferences and essential configuration. Preserve identity, relationships and lifecycle state together with referenced durable files. Do not back up regenerable caches or abandoned temporary files unnecessarily. After confirmed handover, WS owns permanent document content; a2md backs up only retained history/operational records, not a second permanent corpus. Application versions and compatible schema migration/rollback must be reproducible. No plaintext credentials in backups; secure credential restoration/re-entry to be designed.

Automated recovery points every four hours, daily backups, 14-day retention, automatic integrity validation, and pre-upgrade backups for data-affecting changes. Full/incremental/snapshot technology not chosen. RPO/RTO are disaster targets requiring measurement; they do not permit data loss on routine restarts. Recovery from a host/SSD loss requires an independent recovery copy and replacement environment. Backup restoration must not expose deleted or delivered working content through ordinary workspace access; reconcile deletion/delivery history and uncertain external effects before enabling job execution. Historical backup copies may retain deleted bytes until expiry; backup access is restricted. Detailed deletion/recovery ledger and backup-expiry semantics need design approval.

### 7.2 Operational management

Monitor application and dependency health, storage/quota pressure, conversion/delivery/cleanup outcomes, queue growth, request latency and backup health without routine document-content access. Initial configurable storage warning at 75%, critical at 90% with capacity protection; monitor persistent failures, extended queue backlogs, service outages and backup failure. Administrator assistance, alert channels, access, backup validation and operational runbooks to be detailed.

## 8. Acceptance and remaining design gates

| Gate | Required verification |
|---|---|
| Workload | Representative technical/bilingual corpus, upload/format/page-limit cases, fair personal queues and 5/10/20 user scenarios |
| Durability | Restart while jobs run, resume/reconcile without losing acknowledged files/edits; prevent duplicate downstream effects |
| Retention | Simulate meaningful activity, warning/grace/Trash/restore, archive exemption and protected in-flight operations; verify cleanup never affects WS |
| Capacity | Measure retained amplification, preview/transfer resource use, storage reservations and headroom; choose disk/quotas/CPU/RAM from actual results |
| Performance | Interactive target tests and conversion benchmark; explicitly report exclusions and failures |
| Backup | Provision independent storage, verify backup consistency and restoration onto a replacement environment; measure RPO/RTO and reconcile before resume |
| Intranet | Validated deployment artifact import, trusted identity binding and service permissions, no runtime public internet dependency |

Open numerical inputs: deployed MinerU limits and actual throughput/latency; safe global conversion concurrency, queue wait, transfer concurrency; storage amplification and actual residence duration; production CPU/RAM/storage and quotas; detailed measurement protocol, capacity headroom and availability instrumentation. Benchmark handoff is published; results have not been incorporated.

Phase 3 [Core Domain Model and Consistency Requirements](core-domain-model-and-consistency-requirements.md) is approved. DM08.3 clarifies the complete selected handover package as noted above; other W01–W07 policies remain in force. Next phase: **System Architecture and Technology Selection**. No framework, database, storage engine, scheduler or implementation stack is selected.

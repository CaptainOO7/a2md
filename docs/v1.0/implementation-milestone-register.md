# a2md V1.0 — Implementation milestone register (M0–M7)

**Status:** Owner-approved design scope, not implementation authorization. All milestones unimplemented/unaccepted in this design record.  
**Reference:** [Phase 7 design](incremental-implementation-roadmap-and-acceptance-strategy.md), [architecture index](README.md).

M0–M6 are home-independent. Use real home services where applicable, synthetic data, authorized dedicated credentials and bounded live tests; no company network, keys, reports or documents as prerequisites. Corporate integration at M7 only. No implementation of later milestones in an earlier authorized slice unless separately approved. Each milestone requires scope, deterministic tests, relevant real-service checks, recovery and isolation, evidence tied to exact commit and owner acceptance. Failures/fixtures cannot be represented as real integration pass.

| ID | Scope | Dependency | Proposed accepted tag |
|---|---|---|---|
| M0 | Reproducible engineering foundation | MacBook/Python/PostgreSQL | v1.0.0-m0 |
| M1 | Real PDF conversion | M0, MinerU Cloud | v1.0.0-m1 |
| M2 | Minimum complete source-to-WS-surrogate workflow | M1, Paperless/Immich/Trilium | v1.0.0-m2 |
| M3 | Required formats, batch and reliable conversion | M2, qualified provider limits | v1.0.0-m3 |
| M4 | Advanced quality preparation, R04/R05 | M2, source evidence, qualified TokenHub | v1.0.0-m4 |
| M5 | Complete lifecycle and delivery management | M3/M4 as applicable | v1.0.0-m5 |
| M6A/B | Local functional acceptance, then Docker/x240 qualification | M0–M5 | v1.0.0-rc.1 |
| M7 | Enterprise adapter, production and pilot qualification | M6, enterprise approvals/discovery | v1.0.0 |

## M0 — Foundation

- Native Python/uv on macOS ARM64; inspect repository and preserve existing UI assets/Pages; initial FastAPI /api/v1 boundary and structured safe errors; PostgreSQL + Alembic; dedicated local test data; managed artifact directories; minimal durable worker; existing buildless frontend initial identity/workspace API connection.
- Invitation-code identity in test/home only, separate revocable code per test owner, protected verifier, stable owner/session, no browser-selected owner; fail closed and no production mock. Two independent test owners; initial API/repository authorization and scoped retrieval.
- Test job and artifact registration/retrieval via controlled fixture/authorized route, not exposed arbitrary file/command execution. Representative job persists before claim and completes after worker recovery; background execution does not depend on browser.
- Acceptance: reproducible start and migration, valid/invalid/disabled code, own workspaces, cross-owner denial, safe registered artifact retrieval, persisted DB and artifact consistency, API/worker restart with acknowledged state and durable test job, no external API needed, tests and documentation. No actual conversion, AI, delivery, full library, production Dockerfile or enterprise integration. See [M0 handoff](m0-implementation-handoff.md).

## M1 — First real conversion

- Valid single PDF import with actual immutable bytes and metadata, capacity and safe staging; official MinerU Cloud key through protected config, durable job/attempt and polling/retrieval/validation; actual Markdown and required images persisted; basic library and status.
- Acceptance: synthetic PDF real conversion, source/result association and output persistence, reopen after restart, browser closure, invalid key/failure explicit, no cross-owner access. Bounded live budget; no confidential uploads. No unsupported format or full batch requirement yet.

## M2 — Minimum complete workflow

- Source preview, editable acknowledged draft and checkpoint, initial deterministic/human review, approval current revision/quality context; frozen selected package, original (default on, explicit omission) Paperless, required extracted images Immich, Trilium Markdown note. Authorized stable downstream references, exact package receipt, independent local cleanup and lightweight source history.
- Acceptance: approve current revision; edit invalidates prior approval; original/required images/note confirmed and associations correct; actual image accessibility after local cleanup without embedded credentials or automatic public share; partial/uncertain effect preserves preparation and reconciles before retry; no duplicate note or ordinary overwrite; cleanup failure independent; same-owner duplicate history, other owner no signals.
- If installed home-service contract cannot yet satisfy reference or receipt, mark M2 incomplete/explicit scoped limitation; fixtures support development only. Real enterprise WS compatibility not claimed.

## M3 — Conversion breadth and batch reliability

- Qualified PDF/PPT/PPTX and raster formats, visible-slide scope, actual profile limits and possible normalization, chunk only when required/qualified, deterministic full coverage and immutable original. Batch up to 100 independent items, fair owner queues, sequential conversion, cancellation and recovery.
- Acceptance: real supported format conversion, bilingual technical corpus, mixed-batch failure isolation, cancel without source loss, restart/reconcile, explicit page coverage/no truncation, source-vs-provider envelope test without uncontrolled cloud load. Product 200 MB/1000 pages distinct from actual service request limit.

## M4 — Advanced review and quality

- R04 comprehensive history/diff/restore/reconversion candidate; R05 dependency invalidation and selective reinspection; stable mappings to qualified source regions, P0 deterministic and explicit optional P1/P2 AI via TokenHub authorized home credentials; findings/disposition, revision/quality context approval.
- Acceptance: restore new rev preserves prior edits/history; reconversion never overwrites; correct valid regions, relevant stale/reused findings; structured advisory AI output, actual text and permitted VLM qualification (unknown/unavailable explicit, no substitute privilege), no automatic mutation or approval, material findings invalidate affected approval. Synthetic evidence and controlled budget; no company dependency.

## M5 — Complete workspace lifecycle

- Full library/search, collections/tags, frozen selections/bulk actions, archive/Trash/restore, retention alerts and guarded deletion, preferences, notifications, personal storage/quota, delivery conflict/retry/batch/history and minimal ops.
- Acceptance: owner search/aggregate, archive exempt, durable warning and grace, actual Trash interval, restore, protected work and uncertainty block deletion, local cleanup never removes downstream note, delivery conflicts without silent overwrite, preference/job state restart durability.

## M6 — Home functional acceptance and x240

- M6A complete home workflow and regression, primary Chrome/Edge qualification applicable to home, 5/10/20-user and performance measurements without unapproved live load, consistent DB/artifact backup and restore, no blockers. W06 targets and full source/batch envelope qualified or explicit blocker.
- M6B Dockerfile/Compose, target architecture verified, independent deployment API/frontend, worker, PostgreSQL, dedicated volumes, safe config/migrations, startup/recreation/persistence and restart, integrated live workflow across existing home services without modifying/disrupting them; record exact image and commit. No corporate requirements as prerequisite; home release candidate only.
- Acceptance: actual home-service compatibility, all required behavior and deterministic/regression tests, recovery and screenshots, no blockers, owner approval. Annotated rc tag only after authorization.

## M7 — Corporate integration and pilot

- Actual enterprise identity, user/application privilege, internal MinerU, employee-specific internal AI key and WS destination/attachment/receipt contracts; replace home adapters, no direct S3. Corporate-approved transport, malware screening, protected storage/credentials/operator role, production host/capacity/quotas, access policy.
- Independent backups and demonstrated restore/reconciliation, 4h RPO/RTO, 14d retention; W06 performance and 99.5% objective, actual Chrome/Edge Windows/macOS qualification; controlled pilot, actual owner acceptance, resolve blockers and authorize wider rollout.
- Acceptance: full actual corporate lifecycle and isolation/recovery, no test identity/failure controls in production, real service results/limits, security/infrastructure qualification and owner decision. Final v1.0.0 after explicit production qualification. No automatic HA mandate.

## Evidence

Use docs/acceptance/Mx/acceptance-report.md or equivalent approved path. Report exact test commit, environment/service versions, commands, executed pass/fail/skip counts and reason, scope, traceability to Phase 1–6 and Phase 7 decisions, relevant UI captures, real/fixture distinction, failure/restart evidence, limitations/blockers, owner decision. Public reports sanitized, raw logs/keys/addresses/data local. Do not claim a milestone complete from planned tests. Only create accepted annotated release tags with explicit owner authorization.

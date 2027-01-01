# a2md V1.0 — Incremental Implementation Roadmap and Acceptance Strategy

**Status:** Owner-approved Phase 7 (P01–P06; 64 decisions). All seven architecture/functional design phases approved.  
**Decision date:** 2027-01-01  
**Scope:** Implementation planning, acceptance and handoff, not authorization to start coding.  
**References:** [Architecture index](README.md), [Milestone register](implementation-milestone-register.md), [M0 handoff](m0-implementation-handoff.md).

## 1. Baseline and final owner amendments

a2md is an individual knowledge preparation workspace: Import → Convert → Review → Verify → Approve → Deliver. WS authoritative after confirmed handover; no upstream collaboration; essential ownership, durable state, revision/quality-bound approval, frozen package and reconciliation/cleanup independent of delivery remain mandatory. Use the accepted Python-first modular monolith (FastAPI, PostgreSQL, managed artifact storage, durable worker, buildless frontend). Preserve prototype UI and immutable tag `v0.9.0-ui-prototype` peeled commit `97f8692373cb1e001d10f4d57698067f5354fa81`; GitHub Pages remains pinned. Source code unchanged by design publication.

**Final owner-approved environment refinement:** M0–M6 must be independently implementable and verifiable at home, without company intranet access, credentials, endpoints, service discovery reports or confidential data. MacBook Air M1 macOS ARM64 is primary native development environment; x240 Linux home server is independent integrated deployment target after M6A (verify actual architecture/resources). Lenovo T14 remains company-side test reference; production sizing remains benchmark-dependent. Company deployment and corporate qualification begin at M7, not a blocker for home implementation.

| Capability | Home development/integration | Enterprise target |
|---|---|---|
| Identity | Invitation codes per test employee, stable owner/session, revocable protected verifiers; test/home only | Existing enterprise REST identity |
| Conversion | Official MinerU Cloud with dedicated authorized key | Enterprise-hosted MinerU |
| AI | TokenHub account available; qualify text/multimodal model, credential and usage; synthetic content, explicit budget | Individually assigned employee key, shared internal text/VLM endpoint |
| Original documents | Paperless-ngx API | WS-managed original storage |
| Extracted figures/images | Immich API | WS-managed image storage |
| Markdown note | Trilium ETAPI | WS documentation system |
| Logical delivery | Composite WS adapter with all three home connectors | Enterprise WS adapter |
| Persistence | Local PostgreSQL and managed artifact files | Same architecture on qualified host |

Home APIs are real integrations, not exact simulations of corporate contracts. Qualify installed versions and actual responses, stable authorized source/image links in Trilium after local cleanup, asynchronous upload/asset confirmation and uncertainty recovery. No unrestricted public links, service tokens in note content, cross-owner credential fallback, or direct storage access. Paperless is not S3; composite contract imitates WS-mediated behavior. Use separate test subtrees/accounts where available, not existing private user content. No interference with existing x240 services. If a feature is unavailable through a substitute, qualify an appropriate alternative or controlled fixture for that behavior; fixture success never claims actual live capability. No company information to public cloud. TokenHub and MinerU tests opt-in, bounded synthetic/nonconfidential sources, no unrelated project's credentials. Model capability, quota and request limits remain unverified. Home source product envelope remains 200 MB/1000 pages/slides and 100-file batch; provider limits and any split policy must be qualified, not silently revised.

Corporate transport and production-hardening policy from Phase 6 retained. Local HTTP for controlled local tests; approved network/secret policy before production. Do not claim the home deployment is company-ready. Independent backup/restore and benchmark-dependent infrastructure are M7 gates; local DB/artifact coordinated restore required for M6. No automatic HA.

## 2. Decision register

| Group | Topic | Approved range | ADR |
|---|---|---|---|
| P01 | Implementation strategy and milestone structure | P01.1–P01.8 | [ADR-45](adr/045-incremental-implementation-strategy.md) |
| P02 | Development environment and engineering workflow | P02.1–P02.14 | [ADR-46](adr/046-development-environment-engineering.md) |
| P03 | Detailed milestone scope and dependencies | P03.1–P03.8 | [ADR-47](adr/047-milestone-scope-dependencies.md) |
| P04 | Testing acceptance and evidence management | P04.1–P04.12 | [ADR-48](adr/048-testing-acceptance-evidence.md) |
| P05 | Repository versioning and release management | P05.1–P05.12 | [ADR-49](adr/049-repository-versioning-releases.md) |
| P06 | Implementation authorization and production qualification | P06.1–P06.10 | [ADR-50](adr/050-implementation-authorization-production.md) |

## 3. Approved decisions

### P01 — Implementation strategy and milestone structure

Vertical slices over backend-first or unrelated horizontal components; validate the product workflow early.

- **P01.1** — Incremental vertical functional slices, not full backend-first/horizontal infrastructure implementation.
- **P01.2** — Reach narrow genuine source-to-delivery workflow early (M2), with ownership, explicit current approval, complete package confirmation and independently safe cleanup.
- **P01.3** — Eight milestones M0–M7: foundation, first real conversion, complete minimum workflow, conversion breadth/batches, advanced quality, lifecycle/delivery management, home functional acceptance and enterprise qualification.
- **P01.4** — Introduce first usable capabilities progressively; distinguish complete qualification from early slices.
- **P01.5** — Foundational implementation does not wait for discovery reports; live home integrations qualify relevant milestones. Actual corporate discovery/contracts only gate M7; fixtures do not prove real-service compatibility.
- **P01.6** — Incrementally adapt accepted buildless V0.9.0 frontend, preserve visuals/interaction and avoid misleading simulated features.
- **P01.7** — Evidence-based milestone definition of done; scope, tests, applicable real integrations/recovery, blockers, owner acceptance.
- **P01.8** — Localhost functionality before production hardening; retain core ownership/durability and production requirements.

### P02 — Development environment and engineering workflow

Use native Python-first workflow and real home substitutes, not corporate access or simulated production claims. TokenHub model entitlement, Immich/Trilium authorized references and provider versions are qualification tasks.

- **P02.1** — Primary development macOS ARM64 on MacBook Air M1, native Python/FastAPI/uv, PostgreSQL and existing buildless frontend; company T14 remains later test reference.
- **P02.2** — Native uv-managed app and worker, dedicated local PostgreSQL (container preferred if available, native acceptable); no full containerized dev requirement.
- **P02.3** — Official MinerU Cloud API first real conversion on synthetic/nonconfidential sources; cloud API/limits distinct from enterprise self-hosted contract; qualify actual requests/results.
- **P02.4** — Paperless-ngx API home surrogate for original storage and retrieval, not S3-equivalent; no direct underlying file access.
- **P02.5** — Trilium ETAPI home surrogate for note destination, creation/content verification and references; dedicated testing subtree; qualify installed version.
- **P02.6** — Unified WS interface with composite home adapter: Trilium for Markdown, Paperless for originals, Immich for extracted images (owner refinement); no key in links, qualify durable authorized image references after local cleanup; enterprise adapter later.
- **P02.7** — Home integration M2 real conversion, review/approve, Paperless original, Immich assets, Trilium note, complete receipt, local cleanup/history; no claim enterprise WS compatibility.
- **P02.8** — Invitation-code identity in dev/home only (owner refinement): separate revocable code per test principal, protected verifiers, ordinary session, stable owner, no shared impersonation or production mock. TokenHub available for real home AI tests (owner clarification), dedicated a2md credential/budget and synthetic content, qualify capability and use controlled fixtures for unsupported faults.
- **P02.9** — Modular monolith logical API/domain/services/persistence/artifacts/jobs/adapters boundaries, migration/test/config scripts; inspect existing layout, do not relocate accepted assets unnecessarily.
- **P02.10** — Environment profiles local-test/home/x240/intranet; versioned sanitized config templates, uv lock, reproducible commands; no raw secrets, addresses or private artifact paths in public Git.
- **P02.11** — Native local implementation first; production-oriented Dockerfile after local functional acceptance, verify target architecture (Mac ARM64 vs Linux x240) and compatibility; no required container builds every milestone.
- **P02.12** — Independent x240 Compose application with API/frontend, worker, PostgreSQL, maintenance and dedicated persistent volumes; reuse existing services only via APIs; avoid disrupting them.
- **P02.13** — Distinct E1 MacBook development, E2 x240 home integration, E3 company qualification. M0–M6 independent of company intranet, no actual employee data or credentials in home tests; M7 only corporate dependency.
- **P02.14** — Approved scope to feature branch, implementation, deterministic/integration/browser tests, evidence, owner acceptance, merge and verified mirror.

### P03 — Detailed milestone scope and dependencies

Scope and gates defined in milestone register. All M0–M6 depend only on local/home or authorized public substitute services; corporate data and reports not required.

- **P03.1** — M0 reproducible local foundation: uv Python/FastAPI, initial API boundary, PostgreSQL/Alembic, invitation-code authentication and two private test owners, managed artifact registration/retrieval, durable worker with representative test job, restart evidence and test foundations. No real conversion needed.
- **P03.2** — M1 single valid PDF import, retain source, real MinerU Cloud job/attempt polling, retrieve/validate/persist Markdown and required image artifacts, basic library/progress, recover browser/restart/failure, two-owner isolation.
- **P03.3** — M2 minimum complete PDF workflow: source preview, edit/save/checkpoint, basic deterministic/human review, exact revision approval, original to Paperless if selected, required images to Immich, Trilium note, confirmed package and authorized references survive cleanup; partial/uncertain retry safe, same-owner history, no cross-owner signal.
- **P03.4** — M3 required PDF/PPT/PPTX/image formats, qualified conversion profiles and large-source splitting if needed, batch max100, fair sequential owner execution, cancellation/retry/recovery, coverage and source integrity; provider limits distinct from product envelope.
- **P03.5** — M4 R04 revision history/compare/restore/reconversion, R05 granular invalidation, qualified source mapping, P0/P1/P2 inspection, TokenHub home integration with actual permitted text and qualified VLM where available; explicit evidence, findings and approval context, no model mutation/approval or silent privilege fallback.
- **P03.6** — M5 complete library/search/collections/tags, archive/Trash/restore/retention warnings/deletion, preferences/notifications/quotas, advanced delivery conflict/recovery/batches/history and basic ops, protected work and no downstream delete.
- **P03.7** — M6A local complete functional acceptance: regression, real home tests, performance, durability and coordinated restore; M6B Dockerfile/Compose, x240 verified target, persistent volumes, migrations, full workflow and no disruption to existing services; home functional release candidate.
- **P03.8** — M7 actual identity/MinerU/AI/WS adapters, centralized intranet deployment, capacity/performance, corporate security, independent backups/recovery, primary browsers and restricted authorized pilot; no incomplete core functionality left to M7.

### P04 — Testing acceptance and evidence management

Broad deterministic tests, narrow opted-in actual APIs, reproducible evidence. No prior acceptance result transferred to V1.0 without testing.

- **P04.1** — Layered pytest domain/unit/API, real PostgreSQL/artifact/worker, existing Node frontend where suitable, browser E2E, live adapter qualification and owner/UAT; choose exact supporting versions M0.
- **P04.2** — Preserve accepted V0.9.0 visual and appropriate regression suite; adapt obsolete browser-local simulation tests, historical 69/69, 40/40, 25/25 and 9.7/10 are not V1.0 results.
- **P04.3** — Separate deterministic offline/network-free checks from opt-in live/benchmark markers; controlled credentials, quotas, bounded live tests, no chargeable default runs.
- **P04.4** — Independently qualify invite identity, MinerU, TokenHub text/authorized VLM, Paperless, Immich, Trilium, then composite workflow; note creation alone insufficient.
- **P04.5** — Versioned synthetic bilingual corpus with text/tables/formulas/diagrams/OCR, known page/values/assets/discrepancies and safe boundary/failure cases; no confidential data.
- **P04.6** — Fault injection via controlled fixtures, restart/interruption, unknown remote effects, partial WS-surrogate uploads, local cleanup independent of redelivery, capacity protection.
- **P04.7** — At least two independently authenticated test owners from M0, direct/relationship/aggregate/artifact isolation, same-owner duplicates, per-job credential context, cross-session optimistic conflict.
- **P04.8** — Targeted visual and interaction regression, reproducible fixtures/viewports; Chrome development, Edge relevant regression, both M6 home qualification; Windows/macOS primary at M7, Safari/Firefox/actual screen reader deferred.
- **P04.9** — W06 UI/API targets unchanged, 5/10/20 active-user scenarios, separate MacBook/x240/company workload measurements and external latency, qualify bounds without uncontrolled cloud load.
- **P04.10** — Consolidated traceability registry references existing decision/test IDs; one executable scenario may cover multiple requirements, avoid inflated totals.
- **P04.11** — Sanitized commit-bound docs/acceptance/Mx/acceptance-report.md with scope, environment, commands/counts/outcomes, actual integrations, screenshots, performance, defects and owner decision; raw sensitive evidence remains local.
- **P04.12** — Critical/high in-scope blockers, medium explicit owner exception, low backlog; no waiver of essential integrity/isolation, required live integration or reliable handover.

### P05 — Repository versioning and release management

Existing one-way distribution supports annotated version refs; preserve released assets and publish only accepted milestones.

- **P05.1** — GitHub authoritative, Gitee automatic one-way main/release ref mirror; local MacBook development, x240 deployment.
- **P05.2** — Preserve immutable V0.9.0 and historical tags and Pages pin; continue same repository from approved main.
- **P05.3** — Milestone feature branches (feat/v1.0-m0-foundation etc.), use smaller PRs if needed, accepted main.
- **P05.4** — Scope-approved branch, tests, PR evidence, owner merge authorization, verify mirror; material architecture changes require ADR approval.
- **P05.5** — Annotated immutable prerelease tags v1.0.0-m0 through m5, v1.0.0-rc.1 at M6 (increment RC as needed), final v1.0.0 after M7 enterprise qualification; never replace release refs; existing sync requires annotated tags.
- **P05.6** — Release scope, exact commit/tag, test results, real integrations/limitations, screenshots, migrations/recovery and owner acceptance; distinguish home vs enterprise.
- **P05.7** — Light CI for dependency lock/static/backend/API/frontend and persistence as introduced; ordinary checks not dependent on home or company credentials; live calls explicit, Docker build M6.
- **P05.8** — Alembic version-controlled migrations, supported upgrades preserve data, destructive changes review and backup, schema-aware rollback/recovery.
- **P05.9** — Public repo sanitized; no private addresses, credentials, actual data, raw diagnostics, database/artifacts/backups; ignored local config and safe fixtures.
- **P05.10** — M6 Dockerfile, Compose/template, persistent volumes, migration and installation/recovery docs and artifact integrity; locally build verified x240 target, no public image distribution required.
- **P05.11** — M7 authorized transfer: versioned source/archive, lock, offline image bundle, checksum/inventory and guides; no large image archive in Git.
- **P05.12** — About/version metadata identifies app version/build, safe profile/capability info, no private endpoints or secrets; link acceptance evidence.

### P06 — Implementation authorization and production qualification

Functionality-first independent home environment and explicit evidence gates; initial coding not authorized merely by architecture closure.

- **P06.1** — Freeze approved Phases 1–7 and ADRs as baseline after publication; significant deviations require reviewed evidence and ADR amendment.
- **P06.2** — Separate explicit authorization and acceptance per milestone, prerequisite/scope/tests/deferred/evidence; no blanket permission to implement M0–M7.
- **P06.3** — Ordinary implementation choices within approved scope autonomous; material product/domain/technology/external-provider/deployment changes need owner approval.
- **P06.4** — M0–M6 fully home-independent; no company credentials/endpoints/documents/reports required. Qualified substitutes and deterministic fixtures for applicable behavior; fixtures not evidence of actual live service.
- **P06.5** — Separate implemented, verified, owner accepted; accepted/conditional nonblocking explicit/incomplete/rejected; mandatory live tests not replaced with simulations.
- **P06.6** — M6 complete home functional candidate on x240, actual home conversion/delivery and qualified AI, persistence/recovery, limitations disclosed; immutable RC after acceptance.
- **P06.7** — M7 replace/qualify enterprise adapters and deployment, core provider-independent; changes only when verified constraints justify.
- **P06.8** — Production gates actual corporate identity/permissions and MinerU/AI/WS, W06 performance, capacity, corporate transport/security and data handling, independent backup/4h RPO/4h RTO/14d, required browsers, pilot authorization/no blocking defects; not M0–M6 gates.
- **P06.9** — Owner qualification then small controlled pilot, measure use/quality/storage/errors, fix blockers, explicit wider rollout authorization; size/duration pending.
- **P06.10** — Dedicated M0 context block references all approved documentation, exact published baseline, environment, scope/tests, workflow and no premature future implementation; owner must separately authorize coding.

## 4. Milestone and evidence boundaries

See [M0–M7 register](implementation-milestone-register.md) for in-scope deliverables and acceptance criteria. See [M0 handoff](m0-implementation-handoff.md) for implementation-agent instructions. Early milestones may use controlled fixture adapters, but actual live service acceptance requires actual service evidence. No company-intranet dependency in M0–M6; do not block home work on internal assessment. M7 qualifies actual adapters/production requirements, not missing core home features.

Test registry references previous decision/acceptance IDs (Phase 3 domain, Phase 4 architecture, Phase 5 API, Phase 6 safeguards). No newly invented totals or pass counts. Capture exact tested commit, environments, commands, executed outcomes, screenshots, faults and limitations; sanitize public reports. W06 performance targets: workspace 3s; navigation/search 500ms; open Markdown 1s; first source page 2s; no perceptible edit lag; save ack 500ms; light API p95 500ms; observable status 5s; 5/10/20 active users and 99.5% production objective. Separate cloud/remote delay from application measurements, actual throughput/size/capacity unverified. Local restore and restart must preserve acknowledged work; enterprise recovery target 4h RPO/RTO, 14d retention, independent backup mandatory before production.

## 5. Architecture closure and authorization

All 64 Phase 7 decisions approved. All seven phases approved; [architecture index](README.md) and ADRs 001–050 are the reference baseline, with later explicit amendments prevailing. No implementation, deployment, test execution, secret changes or new release tags authorized by this publication. M0 scope has been agreed in design; separate owner authorization to start coding required. PR/merge and annotated tag creation during implementation require owner acceptance. No change to existing public demo or release refs. Use a new dedicated implementation session or equivalent owner-authorized handoff. Record exact published main commit from the publication PR and verify before starting.

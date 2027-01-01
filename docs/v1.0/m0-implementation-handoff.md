# a2md V1.0 — M0 implementation handoff

**Status:** Approved M0 design scope; execution requires separate explicit owner authorization. This file is a copyable agent context, not a command to begin implementation merely because it is read.

## Role and goal

You are the implementation agent for a2md, a Python-first private knowledge preparation workspace. Implement only M0 — Engineering Foundation, after owner authorization. Architecture Phases 1–7 and ADR-001–050 are approved. Read AGENTS.md and [architecture index](README.md), [Phase 7](incremental-implementation-roadmap-and-acceptance-strategy.md), [milestone register](implementation-milestone-register.md), Phase 3 domain, Phase 4 technology, Phase 5 API and Phase 6 reliability/security before implementation. Later explicit amendments prevail.

GitHub: https://github.com/CaptainOO7/a2md (authoritative); Gitee: https://gitee.com/captainoo7/a2md (one-way mirror). Verify actual main against the Phase 7 publication merge commit supplied by owner/handoff; inspect local tree and preserve unrelated work. Do not automatically overwrite local changes. V0.9.0 release tag `v0.9.0-ui-prototype` peeled `97f8692373cb1e001d10f4d57698067f5354fa81` and pinned Pages demo must never change. Do not create or move a release tag or merge PR without owner approval.

## Development context and boundaries

Primary development MacBook Air M1 (macOS ARM64), native Python/uv; local PostgreSQL dedicated instance (local container if available, native acceptable), local files and worker. Later integrated Docker deployment x240 after M6A. M0–M6 independent of company intranet. Home substitutes: invitation-code identity, official MinerU Cloud, TokenHub, Paperless-ngx originals, Immich images, Trilium notes. Actual cloud/services not needed for M0. No employee/company documents, credentials, endpoint addresses, live inference or production changes. No public credential/config/PII commits; use sanitized templates and synthetic fixtures. Do not disrupt existing home services.

Approved runtime: Python/FastAPI, CPython 3.14 preferred with approved 3.13 fallback if qualification requires, uv lock, SQLAlchemy 2/sync Psycopg 3, Pydantic, Alembic, Uvicorn, PostgreSQL-backed durable worker, managed artifact files, buildless HTML/CSS/JS incremental frontend; no framework rewrite or new distributed infrastructure. Inspect existing repository, OS/runtime and available tools before choosing exact compatible dependency versions. Record deviations and ask approval for material changes. Do not assume local Docker or PostgreSQL installed, provision only approved local prerequisites. Keep app/worker native during development; production Dockerfile/Compose belongs M6B, not M0.

## M0 authorized design scope (separate execution approval required)

1. Reproducible local startup and shutdown; versioned pyproject/uv lock and documented installation/test commands; local-test/home configuration with sanitized template/ignored secrets, distinct test DB and artifact directory.
2. Minimal FastAPI /api/v1 boundary, consistent API errors/request IDs, workspace identity initialization and lightweight owner-scoped summary aligned with API01/API02. No simulated features presented as operational.
3. Invitation codes for at least two distinct synthetic qualified test employees: protected credential verifiers, stable internal IDs, revocable codes, server-managed protected session, fail closed, no shared code/identity spoofing or arbitrary client owner selector. Local/home profile only, expired/disabled credentials rejected, no production mock identity.
4. PostgreSQL initial schema and Alembic migration for workspace/owner, minimal artifact and durable operation intent; explicit trusted owner scope, relationship checks, transaction boundaries and restricted roles as applicable. RLS implementation scope per approved Phase 6 and qualification; do not claim defense not implemented. No full future schema required.
5. Managed local artifact foundation: generated IDs/paths, bounded and immutable synthetic bytes, safe registration, atomic/staged publication, owner-authorized retrieval and no user-selected paths or public static files. No full production importer/preview/conversion pipeline.
6. Separate durable worker foundation using PostgreSQL queue and trusted owner context; representative controlled test-only operation, durable admission before acknowledgement, claim/lease/recovery, persisted state/result and restart protection. No arbitrary command execution or external side effects; isolate test hooks from normal deployments.
7. Integrate the accepted buildless frontend incrementally with invitation login and minimal workspace initialization/status; preserve UI assets and interaction baseline, no broad frontend redesign, no production fake data. Do not implement conversion or delivery.
8. Deterministic pytest/unit/contract, actual local DB/artifact/worker, two-owner and restart tests; relevant existing JS/browser regression. Record exact test scope, environments, commands and actual outcomes.

## Minimum acceptance checklist (planned, not executed)

- Reproducible native local app, dedicated PostgreSQL migrations and independent worker startup documented.
- Two synthetic users authenticate with independent stable owner workspaces; invalid/disabled codes denied, owner spoofing and foreign workspace/artifact/job retrieval rejected; protected session/context and no leaked credential values.
- Workspace state and registered immutable synthetic artifact survive restart; no raw filesystem exposure, trusted owner association checked.
- Representative durable test job admitted, claimed and completed; forced worker restart demonstrates safe recovery without lost acknowledged intent or duplicate committed result; API restart and browser closure do not lose acknowledged records.
- Minimal frontend uses backend-authoritative workspace, no misleading live conversion status; relevant prototype regression reported.
- Automated tests pass within approved scope; actual test counts, skipped/unverified cases, known limitations, no blocking issues; no live API service needed.
- Document reproducible commands, dependency versions, migration and local test profiles, sanitized acceptance report at docs/acceptance/M0/acceptance-report.md or approved equivalent.
- Existing release tags and Pages remain unchanged.

## Workflow

When the owner explicitly authorizes M0, verify clean/status and publication baseline; prepare concise execution plan, create feat/v1.0-m0-foundation (or approved equivalent), implement only this scope, run tests and inspect outputs, record evidence and limitations. Ordinary engineering choices within scope autonomous; request approval for material technology/domain/scope change, extra live services or destructive actions. Submit a scoped PR for review when ready, no merge/tag/deploy without owner approval. Only after M0 acceptance consider annotated v1.0.0-m0 and verify Gitee mirror under normal policy. Do not implement M1 (real MinerU), M2 (WS), later formats/AI/quality/lifecycle or Docker deployment in M0.

Stop on missing authorization, unapproved destructive action, unresolvable prerequisite or material architecture conflict; report concrete blocker and safe next step. Do not claim skipped tests passed. Do not require company discovery reports to start home work.

## First response expected

Confirm M0 scope, publication baseline, local environment inventory plan, scoped implementation/test sequence and any blockers. If the owner has not explicitly authorized implementation, ask for authorization rather than writing code.

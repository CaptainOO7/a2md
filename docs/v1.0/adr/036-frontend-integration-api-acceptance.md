# ADR-036 — Frontend integration, contract validation and acceptance

- **Status:** Accepted (owner approved API10.1–API10.18)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 5 API and frontend integration design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md)

## Context and alternatives

Alternatives: rewrite, direct HTTP replacement, incremental modularization; choose incremental with OpenAPI and layered acceptance. No implementation authorization.

## Decision

- API10.1: Incremental module extraction around unified API boundary; preserve V0.9.0 HTML/CSS/JS and interaction semantics, no framework rewrite.
- API10.2: Separate backend domain/job/preferences, WS delivered content, browser transient cache/unsaved input and presentation state.
- API10.3: Unified same-origin API client for versions, identity, errors, deadlines, cancellation, correlation, ETag, idempotency and safe retry; no direct external-service calls.
- API10.4: Identity-bound startup: shell, trusted identity, initialize, preferences/capabilities/summary, validated resume, lazy detail; clear old owner cache and reject stale responses, no automatic jobs or separate login.
- API10.5: Adaptive consolidated polling visible active initially 2–3s, suspend when no jobs, hidden backoff, immediate foreground refresh, stale indication, notifications separate; browser closure does not cancel.
- API10.6: Responsive local editing, debounce (illustrative 500–1000ms), serialize/coalesce saves with expected version, preserve unsaved memory, distinguish save states and old responses; W06 request acknowledgment separate.
- API10.7: Cross-tab/device optimistic conflict: 412 preserve input, compare/reconcile explicitly, no last-write-wins, CRDT or collaborative locks.
- API10.8: Flush acknowledged content before checkpoint-sensitive actions; validate current revision/quality/plan and exact warning ack; replan/reconfirm if changed, never auto approve.
- API10.9: Formal design + version-controlled OpenAPI + executable semantic contract tests; HTTP shapes, headers, enums, errors, binary, auth and pagination covered.
- API10.10: Preserve buildless JavaScript with lightweight JSDoc/type/schema checks; generation tooling conditional; centralized contract constants; no runtime TypeScript rewrite.
- API10.11: Version /api/v1, compatibility checks including enum and semantic changes; coordinated release, handle stale browser tabs after upgrade, no premature parallel version support.
- API10.12: Central error mapping per API01; bounded read retry, same idempotency key for safe replay, revalidate stale edits, reconcile unknown mutation outcomes; no blind approval/delete/delivery repeat.
- API10.13: Layered domain/unit/contract, real PostgreSQL/artifact integration, adapter fixtures, frontend deterministic, browser E2E, real-service, fault injection and pilot tests; pytest candidate and retain Node tests where appropriate.
- API10.14: Environment isolation; synthetic identities and fixtures only in tests, qualified internal services in staging/pilot, no production mock auth/scenario tools, no prototype backup as evidence.
- API10.15: Preserve visual/interaction baseline and keyboard/responsive behavior; Chrome and Edge Windows/macOS required, Safari/Firefox/actual screen reader deferred; reproducible fixtures and review necessary changes.
- API10.16: Complete source-to-WS end-to-end journeys including confirmed cleanup/history, duplicate owner isolation, batch, edits, findings, conflicts, partial/uncertain delivery, lifecycle/restart/restore.
- API10.17: W06 targets and 5/10/20 active-user scenarios; 200 MB/1000 pages/100-file product boundaries separate from provider capacity. Test T14 reference, benchmark-dependent production sizing and throughput.
- API10.18: Requirement-traceable milestone, pilot and production gates; approved security, contracts, E2E, real service, permissions, browser, retention, independent backup/restore, performance, no blocking defects and owner authorization.

## Consequences and verification

FAT01–FAT66 (66): modular integration, identity, polling, saves/conflicts, checkpoint, contracts, errors, test isolation, UI, E2E, performance and gates. See the formal design acceptance traceability and release gates. No execution results claimed. Cross-cutting identity, conditional mutation, durable admission, authorization and compatibility requirements apply. Exact schemas and implementation are subject to subsequent approved scope; Phase 6 security/reliability and benchmark-dependent inputs remain open.

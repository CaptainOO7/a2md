# ADR-035 — Preferences, notifications and operational APIs

- **Status:** Accepted (owner approved API09.1–API09.15)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 5 API and frontend integration design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md)

## Context and alternatives

Alternatives: browser-local settings/backup, comprehensive admin UI, narrow personal APIs plus restricted operations. Adopt narrow split with independent backup production gate.

## Decision

- API09.1: Server-authoritative personal preferences, device-local transient presentation only; owner-scoped across devices.
- API09.2: Typed versioned preference schema: general/startup, workspace/editor, qualified conversion/verification profile, inspector and WS destination/original inclusion; no policy override.
- API09.3: GET/PATCH /preferences with ETag/If-Match partial updates; POST /preferences/reset explicit non-destructive confirmation; immediate save, no global Save.
- API09.4: Stored defaults distinct from effective authorization; validate at admission, no silent credential/profile/destination substitution; frozen jobs unchanged.
- API09.5: Durable in-app notifications required; toast supplementary, external channels optional; notifications survive restart/browser closure.
- API09.6: Meaningful retention/storage/job failure/conflict/handover/service events; severity, aggregation and dedup, no routine per-stage spam.
- API09.7: GET /notifications and /notifications/{id}; PATCH /notifications/{id} read state; POST /notifications/read bounded selected set/snapshot; unread summary independent of domain actions.
- API09.8: Retention warning durably recorded before automatic transition, full grace after warning; dedupe per cycle, supersede old reminders, no read ack required, warning evidence independent of UI notification lifetime.
- API09.9: GET /workspace/storage owner usage by source/artifacts/revisions/cache, charged usage, reservations, reclaimable, quota, capacity status and measurement time; count each owned reference once.
- API09.10: Global physical utilization initial 75% warning, 90% critical; reserve capacity, reject unsafe increases, preserve acknowledged work, no arbitrary automatic deletion.
- API09.11: GET /workspace/operations bounded owner-only consolidated summary; original job APIs authoritative, support adaptive polling.
- API09.12: Authorized source/Markdown downloads, not handover; GET /about actual version/capabilities; remove full browser backup/restore/clear and prototype tools; no portable full-workspace format initially.
- API09.13: Separate /operations/ namespace with verified operator entitlement; no automatic cross-owner document access; exact authorization Phase 6.
- API09.14: GET /operations/overview, /dependencies, /queues, /storage, /backups, /alerts; restricted /health/live and /health/ready; redacted aggregate diagnostics, independent dependency outage not restart loop.
- API09.15: GET /operations/backups and /backups/{id}; POST /operations/backup-runs (authorized audited durable admission), GET /operations/backup-runs/{id}; independent storage, 4h RPO/RTO, 14d retention and integrity; no browser backup download or restore endpoint; controlled maintenance restore/reconcile before resume.

## Consequences and verification

POT01–POT44 (44): preferences, capability constraints, notifications, retention, quota, polling, export, operator boundary, backup/recovery. See the formal design acceptance traceability and release gates. No execution results claimed. Cross-cutting identity, conditional mutation, durable admission, authorization and compatibility requirements apply. Exact schemas and implementation are subject to subsequent approved scope; Phase 6 security/reliability and benchmark-dependent inputs remain open.

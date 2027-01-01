# ADR-043 — Reliability backup and disaster recovery

- **Status:** Accepted (owner approved S07.1–S07.6)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 6 formal design](../security-privacy-reliability-and-operational-design.md), [Phase 5 API design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md)

## Context and alternatives

Local functional recovery and production disaster recovery are distinct. No independent backup currently available; production blocked until provisioned and demonstrated.

## Decision

- S07.1: PostgreSQL durable operation intent, claim, execute, persist, recover/reconcile for conversion, verification, delivery, cleanup; no separate broker.
- S07.2: Routine restart/browser closure/network/worker/dependency interruption preserves acknowledged work, jobs and reconciliation; P0/manual continue where authorized.
- S07.3: Consistent database and referenced artifacts, staged publication, recoverable cleanup and coordinated recovery.
- S07.4: Localhost implement coordinated DB/artifact backup and restore; primary-host backup useful for development only, independent storage needed for disaster recovery.
- S07.5: Keep 4h disaster RPO, 4h RTO, 14-day retention, measured independent backup and restore/reconciliation before production; defer production storage qualification, no plaintext secret backup.
- S07.6: Single-host initially; no automatic failover, K8s/distributed DB/object store/cross-site replication or complex DR orchestration.

## Consequences and verification

Cross-cutting functional checks (unnumbered): Browser closure, worker/API restart, partial effects, DB/artifact consistency, local restore and production independent recovery. See the formal design for local functional versus production qualification gates. No tests are claimed to have passed. Exact technology/implementation choices and numerical limits remain subject to approved milestone scope and actual internal evidence.

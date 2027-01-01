# ADR-021 — Durable asynchronous execution

- **Status:** Accepted (owner approved A05.1–A05.15)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3](../core-domain-model-and-consistency-requirements.md), [Phase 2](../deployment-workload-and-operational-requirements.md), [Phase 1](../requirements-and-architectural-principles.md)

## Context and alternatives

Compare PostgreSQL-backed work queue, a qualified Python PostgreSQL job library (e.g. Procrastinate), Celery/broker, RQ/Redis and workflow engines. Workload is modest but external side effects demand durable business-level recovery.

## Decision

- A05.1–A05.3: Distinct bounded workload lanes (conversion, deterministic/AI verification, preview, delivery, cleanup, maintenance/reconciliation). Narrow PostgreSQL-backed Python worker implementation; evaluate Procrastinate only if it fits approved semantics. No separate broker initially; SKIP LOCKED candidate for queue claiming, not proof of invariants.
- A05.4–A05.6: Separate logical business job, physical attempt and durable internal work item (poll/retrieve/normalize, etc.). Continuation is not a new remote attempt. Atomically persist admission and work item before acknowledgment. Short claims with database-time leases, heartbeat, generation/fencing, stale-result rejection. Fencing is local, not remote idempotency.
- A05.7–A05.8: Fair scheduling across eligible employees (round-robin, FIFO among eligible work), atomic per-user/global/document capacity reservations; delayed retries do not block unrelated eligible work. Default one conversion and one delivery per employee, independently bounded. Local work slots distinct from persisted remote MinerU slots, WS transfers and storage; remote slot remains occupied through uncertainty until safe resolution.
- A05.9–A05.10: Indexed adaptive polling (illustrative 1–2s local discovery; separate remote polling); optional LISTEN/NOTIFY wakeup only, polling fallback authoritative. Failure-specific bounded backoff/jitter and rate-limit handling. Safe local retries versus remote attempts; ambiguous writes reconcile, no blind retry after lease expiry. Cooperative cancellation, separate logical and physical cancellation, linearized result acceptance.
- A05.11–A05.12: Domain-specific durable step handlers, not generic DAG orchestration. Load/validate context, bounded action, durable transition/continuation, release claim. One worker runtime with independent lane budgets/bounded pools and isolated unsafe/CPU-heavy subprocesses. Exact counts measured.
- A05.13–A05.15: Durable scheduled maintenance, coalescing missed scans and rechecking eligibility; sanitized per-owner status and meaningful progress, aggregate operational metrics, controlled intervention. Acceptance JT01–JT17.

## Consequences and verification

Strong recovery without extra broker operations; database claims and capacity contention require tests. Short transactions and persisted external intent required. No exactly-once guarantee for remote effects lacking sufficient provider contract.

Acceptance: JT01–JT17 in the [Phase 4 acceptance catalog](../system-architecture-and-technology-selection.md#4-architectural-acceptance-catalog). No tests are claimed to have passed here. Implementation requires detailed contract and approved milestone scope.

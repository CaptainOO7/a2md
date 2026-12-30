# ADR-005 — Processing topology

- **Status:** Accepted (owner decision D05)
- **Decision date:** 2026-12-30
- **Baseline:** [V1.0 requirements and architectural principles](../requirements-and-architectural-principles.md)

## Context

A dedicated MinerU server provides REST conversion. Multiple employees share conversion capacity. Internal AI capabilities exist at a shared endpoint with key-dependent access (ADR-006).

## Decision

**D05.1–D05.4:** Backend-mediated durable asynchronous job orchestration; MinerU is primary conversion engine, no second engine assumed. Keep batch sequential by default, allow capacity-limited concurrency across users with basic fair scheduling.

**D05.5:** Support authorized internal AI services for optional verification assistance; ordinary users have text-only model access and multimodal access is restricted by credential privilege. Basic workflow must function without AI.

**D05.6:** Maintain a replaceable conversion-engine interface, not a speculative distributed execution platform.

## Alternatives considered

- Browser-direct invocation: exposes service details and complicates durable recovery/authorization.
- Synchronous backend request: couples UI request lifetime to long conversion.
- Durable asynchronous backend orchestration: selected.
- Self-host additional conversion engine: not justified now.

## Consequences

Conversion survives browser closure; retry/reconciliation and cancellation semantics depend on actual API. Conversion artifacts and source evidence should be evaluated before promising mapping or automated findings. Do not assume parallel capacity or that all formats are directly supported.

## Follow-up / verification

Verify MinerU deployed contract/version, formats, artifacts, progress/cancellation/retry, limits and throughput; establish scheduling/queue requirements. No broker, framework, database or worker topology chosen.

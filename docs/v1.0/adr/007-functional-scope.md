# ADR-007 — V1.0 functional scope

- **Status:** Accepted (owner decision D07)
- **Decision date:** 2026-12-30
- **Baseline:** [V1.0 requirements and architectural principles](../requirements-and-architectural-principles.md)

## Context

V0.x is a complete frontend simulation. V1.0 must provide end-to-end functional value without duplicating WS or depending on speculative AI accuracy.

## Decision

**D07.1:** All P0 capabilities in the [requirements baseline](../requirements-and-architectural-principles.md#6-functional-requirements-and-priorities) are required for acceptance, including R04 and R05 during preparation and bounded automated verification.

**D07.2:** Text LLM assistance is desirable (P1), not release-blocking.

**D07.3:** Multimodal verification optional/deferred unless easily integrated and authorized.

**D07.4:** WS is the only real delivery integration required in V1.0.

**D07.5:** External programmatic ingestion deferred.

**D07.6:** Direct Markdown download remains available without WS delivery.

**D07.7:** Preserve soft approval gate: explicit acknowledgment permits unapproved delivery.

## Alternatives considered

- Minimal converter-only release: insufficient functional continuity with prototype.
- AI-first or enterprise-wide collaboration: unnecessary dependency and scope expansion.
- Complete preparation workflow with bounded automated verification and optional AI: selected.

## Consequences

Maintain the accepted interaction baseline unless changed requirements justify changes (server-side persistence, terminal WS handover, history-only delivered entries and removal of prototype tools). Do not promise full automated error detection; manual review remains essential. No WS bidirectional synchronization or upstream collaboration.

## Follow-up / verification

Derive measurable FR acceptance tests and deployment/workload targets; use end-to-end scenarios S01–S05 plus isolation and authorization coverage. Architecture and implementation scopes require approval before coding.

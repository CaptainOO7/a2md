# ADR-048 — Testing acceptance and evidence management

- **Status:** Accepted (owner approved P04.1–P04.12)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 7 formal design](../incremental-implementation-roadmap-and-acceptance-strategy.md), [Architecture index](../README.md), [Milestone register](../implementation-milestone-register.md).

## Context and alternatives

Broad deterministic tests, narrow opted-in actual APIs, reproducible evidence. No prior acceptance result transferred to V1.0 without testing.

## Decision

- P04.1: Layered pytest domain/unit/API, real PostgreSQL/artifact/worker, existing Node frontend where suitable, browser E2E, live adapter qualification and owner/UAT; choose exact supporting versions M0.
- P04.2: Preserve accepted V0.9.0 visual and appropriate regression suite; adapt obsolete browser-local simulation tests, historical 69/69, 40/40, 25/25 and 9.7/10 are not V1.0 results.
- P04.3: Separate deterministic offline/network-free checks from opt-in live/benchmark markers; controlled credentials, quotas, bounded live tests, no chargeable default runs.
- P04.4: Independently qualify invite identity, MinerU, TokenHub text/authorized VLM, Paperless, Immich, Trilium, then composite workflow; note creation alone insufficient.
- P04.5: Versioned synthetic bilingual corpus with text/tables/formulas/diagrams/OCR, known page/values/assets/discrepancies and safe boundary/failure cases; no confidential data.
- P04.6: Fault injection via controlled fixtures, restart/interruption, unknown remote effects, partial WS-surrogate uploads, local cleanup independent of redelivery, capacity protection.
- P04.7: At least two independently authenticated test owners from M0, direct/relationship/aggregate/artifact isolation, same-owner duplicates, per-job credential context, cross-session optimistic conflict.
- P04.8: Targeted visual and interaction regression, reproducible fixtures/viewports; Chrome development, Edge relevant regression, both M6 home qualification; Windows/macOS primary at M7, Safari/Firefox/actual screen reader deferred.
- P04.9: W06 UI/API targets unchanged, 5/10/20 active-user scenarios, separate MacBook/x240/company workload measurements and external latency, qualify bounds without uncontrolled cloud load.
- P04.10: Consolidated traceability registry references existing decision/test IDs; one executable scenario may cover multiple requirements, avoid inflated totals.
- P04.11: Sanitized commit-bound docs/acceptance/Mx/acceptance-report.md with scope, environment, commands/counts/outcomes, actual integrations, screenshots, performance, defects and owner decision; raw sensitive evidence remains local.
- P04.12: Critical/high in-scope blockers, medium explicit owner exception, low backlog; no waiver of essential integrity/isolation, required live integration or reliable handover.

## Consequences and verification

See the milestone register and approved acceptance requirements. All M0–M6 work independent of corporate services, with synthetic/nonconfidential data, bounded live tests and actual home-service qualification. M7 handles actual enterprise integration and production gates. No implementation or tests authorized by this ADR alone; owner authorization and evidence required for each milestone.

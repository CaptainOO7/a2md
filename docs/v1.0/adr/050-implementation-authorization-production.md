# ADR-050 — Implementation authorization and production qualification

- **Status:** Accepted (owner approved P06.1–P06.10)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 7 formal design](../incremental-implementation-roadmap-and-acceptance-strategy.md), [Architecture index](../README.md), [Milestone register](../implementation-milestone-register.md).

## Context and alternatives

Functionality-first independent home environment and explicit evidence gates; initial coding not authorized merely by architecture closure.

## Decision

- P06.1: Freeze approved Phases 1–7 and ADRs as baseline after publication; significant deviations require reviewed evidence and ADR amendment.
- P06.2: Separate explicit authorization and acceptance per milestone, prerequisite/scope/tests/deferred/evidence; no blanket permission to implement M0–M7.
- P06.3: Ordinary implementation choices within approved scope autonomous; material product/domain/technology/external-provider/deployment changes need owner approval.
- P06.4: M0–M6 fully home-independent; no company credentials/endpoints/documents/reports required. Qualified substitutes and deterministic fixtures for applicable behavior; fixtures not evidence of actual live service.
- P06.5: Separate implemented, verified, owner accepted; accepted/conditional nonblocking explicit/incomplete/rejected; mandatory live tests not replaced with simulations.
- P06.6: M6 complete home functional candidate on x240, actual home conversion/delivery and qualified AI, persistence/recovery, limitations disclosed; immutable RC after acceptance.
- P06.7: M7 replace/qualify enterprise adapters and deployment, core provider-independent; changes only when verified constraints justify.
- P06.8: Production gates actual corporate identity/permissions and MinerU/AI/WS, W06 performance, capacity, corporate transport/security and data handling, independent backup/4h RPO/4h RTO/14d, required browsers, pilot authorization/no blocking defects; not M0–M6 gates.
- P06.9: Owner qualification then small controlled pilot, measure use/quality/storage/errors, fix blockers, explicit wider rollout authorization; size/duration pending.
- P06.10: Dedicated M0 context block references all approved documentation, exact published baseline, environment, scope/tests, workflow and no premature future implementation; owner must separately authorize coding.

## Consequences and verification

See the milestone register and approved acceptance requirements. All M0–M6 work independent of corporate services, with synthetic/nonconfidential data, bounded live tests and actual home-service qualification. M7 handles actual enterprise integration and production gates. No implementation or tests authorized by this ADR alone; owner authorization and evidence required for each milestone.

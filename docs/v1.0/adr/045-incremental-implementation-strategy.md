# ADR-045 — Implementation strategy and milestone structure

- **Status:** Accepted (owner approved P01.1–P01.8)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 7 formal design](../incremental-implementation-roadmap-and-acceptance-strategy.md), [Architecture index](../README.md), [Milestone register](../implementation-milestone-register.md).

## Context and alternatives

Vertical slices over backend-first or unrelated horizontal components; validate the product workflow early.

## Decision

- P01.1: Incremental vertical functional slices, not full backend-first/horizontal infrastructure implementation.
- P01.2: Reach narrow genuine source-to-delivery workflow early (M2), with ownership, explicit current approval, complete package confirmation and independently safe cleanup.
- P01.3: Eight milestones M0–M7: foundation, first real conversion, complete minimum workflow, conversion breadth/batches, advanced quality, lifecycle/delivery management, home functional acceptance and enterprise qualification.
- P01.4: Introduce first usable capabilities progressively; distinguish complete qualification from early slices.
- P01.5: Foundational implementation does not wait for discovery reports; live home integrations qualify relevant milestones. Actual corporate discovery/contracts only gate M7; fixtures do not prove real-service compatibility.
- P01.6: Incrementally adapt accepted buildless V0.9.0 frontend, preserve visuals/interaction and avoid misleading simulated features.
- P01.7: Evidence-based milestone definition of done; scope, tests, applicable real integrations/recovery, blockers, owner acceptance.
- P01.8: Localhost functionality before production hardening; retain core ownership/durability and production requirements.

## Consequences and verification

See the milestone register and approved acceptance requirements. All M0–M6 work independent of corporate services, with synthetic/nonconfidential data, bounded live tests and actual home-service qualification. M7 handles actual enterprise integration and production gates. No implementation or tests authorized by this ADR alone; owner authorization and evidence required for each milestone.

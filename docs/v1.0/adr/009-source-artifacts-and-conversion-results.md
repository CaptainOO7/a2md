# ADR-009 — Original documents and source artifacts

- **Status:** Accepted (owner decision DM02)
- **Decision date:** 2026-12-31
- **Baseline:** [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md), [Phase 1](../requirements-and-architectural-principles.md), [Phase 2](../deployment-workload-and-operational-requirements.md)

## Context and alternatives

Mutable originals or overwritten conversion outputs destroy provenance; copying assets per revision wastes space. Separate immutable artifacts, result candidates and regenerable previews.

## Decision

- DM02.1–DM02.8: Originals are immutable durable binary evidence; the exact original PPT/PPTX is retained even when a PDF representation is generated. Each accepted conversion produces a separately identifiable immutable result with extracted assets and mapping associated with that result; preserve engine/version/settings where exposed. Re-conversion produces a candidate; only explicit adoption changes working content. Preview caches are regenerable. Track references and ownership before cleanup. Deliver the selected Markdown and every required referenced asset, and the original attachment according to DM08.3 (default on, explicit Markdown-only allowed).

## Consequences and verification

Validate ownership and immutability through cross-entity acceptance tests. No specific persistence technology selected.

 
Further details and remaining evidence gates are recorded in the [Phase 3 requirements](../core-domain-model-and-consistency-requirements.md). Approval does not authorize implementation.

# ADR-013 — Source mapping and granular verification (R05)

- **Status:** Accepted (owner decision DM06)
- **Decision date:** 2026-12-31
- **Baseline:** [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md), [Phase 1](../requirements-and-architectural-principles.md), [Phase 2](../deployment-workload-and-operational-requirements.md)

## Context and alternatives

Offsets break after insertion; hash-only identities confuse repeated blocks. Full invalidation wastes work; direct-only invalidation misses dependencies. Explicit scopes with conservative fallback offer sound selective reinspection.

## Decision

- DM06.1: Verify conversion completeness, fidelity, structure, readability, assets and traceability, not domain/scientific truth or business authorization.
- DM06.2: Address immutable original, page/slide, derived representation, region ID/type, bounding box and coordinate transform metadata where available; normalize coordinates when applicable.
- DM06.3: Stable logical block identities with revision-specific positions/content/hash; conservative lineage or new identity for uncertain split/merge/rewrite.
- DM06.4: Many-to-many source-region/block mapping, provenance (engine, deterministic, heuristic, user-confirmed) distinct from validity (valid, needs reinspection, unmapped, not applicable). Mapping is not proof of correctness.
- DM06.5: Document/page/block/table checks mandatory within supported evidence; cell/span finer-grained when reliable, fall back to block. Cross-block checks bounded.
- DM06.6: Separate verification run, check definition/result, finding and decision; record passed, failed, unassessed coverage and evidence, not just findings.
- DM06.7: Severity high/medium/low/informational; immutable decision history (unreviewed, resolved, false positive, accepted as-is) distinct from current applicability.
- DM06.8–DM06.10: Dependency-aware invalidation; check scope and fingerprint covers relevant content, source mapping, assets and check definition. Immediately invalidate changed draft dependencies; carry forward only proven-equivalent evidence. Preserve unaffected blocks; reconcile moves/splits/merges/deletions conservatively, fallback to larger scope or full document when uncertain; missing deleted source material can generate new completeness findings. New conversion uses new provenance.
- DM06.11: P0 deterministic/manual verification; P1 optional text AI; P2 optional authorized multimodal AI. Same internal endpoint, individual credential privileges. Label AI evidence; no automatic approval, credential escalation or external content transfer. Distinguish independent source evidence from converter-derived text.
- DM06.12–DM06.13: Report measurable mapping/assessment coverage, findings and stale/unassessed evidence, not unvalidated accuracy percentages; preserve accepted inspector interactions. Adopt VI-01–VI-16. MinerU metadata capabilities remain unverified.

## Consequences and verification

The following VI invariants are binding. Validate them with the cross-entity acceptance baseline before production.

| ID | Invariant |
|---|---|
| VI-01 | Source regions refer to immutable original and identifiable representation. |
| VI-02 | Block identity independent of physical position. |
| VI-03 | Mapping supports many-to-many. |
| VI-04 | Explicit mapping provenance and validity. |
| VI-05 | Valid mapping does not imply verified content. |
| VI-06 | Verification references immutable inputs and identifiable evidence. |
| VI-07 | Passed, failed and unassessed checks distinguishable. |
| VI-08 | Human decisions historically preserved. |
| VI-09 | Modification invalidates affected dependencies, not necessarily whole document. |
| VI-10 | Carry evidence forward only if relevant dependencies valid. |
| VI-11 | Uncertain mapping/reconciliation triggers conservative invalidation. |
| VI-12 | AI findings distinguishable from deterministic findings. |
| VI-13 | AI cannot automatically approve. |
| VI-14 | No accuracy claim beyond evidence. |
| VI-15 | Mappings/findings/evidence/decisions isolated by ownership. |
| VI-16 | Content-bearing verification follows retention and cleanup. |

 
Further details and remaining evidence gates are recorded in the [Phase 3 requirements](../core-domain-model-and-consistency-requirements.md). Approval does not authorize implementation.

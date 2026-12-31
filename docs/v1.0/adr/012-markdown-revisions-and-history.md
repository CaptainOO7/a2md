# ADR-012 — Markdown revisions and history (R04)

- **Status:** Accepted (owner decision DM05)
- **Decision date:** 2026-12-31
- **Baseline:** [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md), [Phase 1](../requirements-and-architectural-principles.md), [Phase 2](../deployment-workload-and-operational-requirements.md)

## Context and alternatives

Delta storage and branching add complexity without demonstrated need. Snapshots simplify independent integrity and restore. Last-write-wins loses work; collaborative editing is unnecessary.

## Decision

- DM05.1–DM05.2: One mutable durable working draft, immutable conversion outputs and immutable committed revisions. Full Markdown snapshots (not deltas); referenced immutable assets are not duplicated per revision.
- DM05.3: Continuous autosave; meaningful checkpoints at initial adoption, explicit saves, editing session boundaries, reconversion adoption, restore, verification, approval and delivery when content changed. Avoid duplicate checkpoints when effective content and provenance are equivalent. Thresholds deferred.
- DM05.4: Linear append-only history; restore an older revision as a new revision, retaining previous history; reconversion candidates not branches.
- DM05.5: P0 deterministic line/inline and bounded Markdown-structural comparisons (headings, paragraphs, lists, tables/cells, images, code, math; text fallback). Compare arbitrary revisions, draft, original output or new candidate; AI semantic explanation optional future.
- DM05.6: Revision identity, document, sequential number, parent, content/hash, origin, conversion/restore provenance, timestamp, actor, optional description, immutable asset references. Integrity covers assets/provenance.
- DM05.7: Preserve acknowledged uncommitted edits in checkpoint before restore/replacement; full adoption and manual editing; no automated three-way merge or patch application required.
- DM05.8: Verification/approval/delivery use committed inputs; changed working draft immediately makes approval noncurrent; historical approval preserved; restoration does not reinstate approval; selective verification reevaluation.
- DM05.9: Full history during active/archive/Trash and pending cleanup; remove content after safe handover/purge, no individual revision deletion in V1.0; W07 backup expiry.
- DM05.10–DM05.11: Optimistic concurrency with separate draft version, reject stale writes and preserve unsaved client content for comparison/recovery. Adopt RI-01–RI-14.

## Consequences and verification

The following RI invariants are binding. Validate them with the cross-entity acceptance baseline before production.

| ID | Invariant |
|---|---|
| RI-01 | At most one authoritative working draft per document. |
| RI-02 | Committed revisions immutable. |
| RI-03 | Linear append-only history during preparation. |
| RI-04 | Conversion results distinct from revisions. |
| RI-05 | Equivalent effective content and provenance do not require duplicate checkpoints. |
| RI-06 | Restore creates new revision. |
| RI-07 | Preserve acknowledged edits before content replacement. |
| RI-08 | Approval references exact committed revision. |
| RI-09 | Modified draft cannot automatically inherit approval. |
| RI-10 | Referenced assets remain available for retained revisions. |
| RI-11 | Stale writes cannot silently overwrite newer acknowledged content. |
| RI-12 | Delivery uses immutable committed revision. |
| RI-13 | Remove revision content after confirmed handover/safe cleanup or permanent deletion. |
| RI-14 | Drafts, revisions and assets strictly owner isolated. |

 
Further details and remaining evidence gates are recorded in the [Phase 3 requirements](../core-domain-model-and-consistency-requirements.md). Approval does not authorize implementation.

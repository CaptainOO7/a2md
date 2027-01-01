# ADR-031 — Markdown revisions and source mapping

- **Status:** Accepted (owner approved API05.1–API05.15)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 5 API and frontend integration design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md)

## Context and alternatives

Alternatives: mutable text only, branch/merge history, linear snapshots. Use linear immutable checkpoints and revision-specific evidence, addressing R04 and R05.

## Decision

- API05.1: GET /documents/{id}/draft returns saved content, draft version and ETag; draft version distinct from immutable revision.
- API05.2: PUT /documents/{id}/draft initially full text with If-Match; 200 updated representation, 412 stale, 428 absent, 409 ineligible; no silent overwrite.
- API05.3: POST /documents/{id}/draft conditional idempotent actions (create_checkpoint, restore_revision, adopt_conversion_result, confirm_mapping); return updated draft.
- API05.4: Checkpoint preserves acknowledged edits; meaningful immutable full snapshots; no checkpoint per keystroke.
- API05.5: GET /documents/{id}/revisions and /revisions/{rid}; owner-scoped history preserved during preparation, no individual revision deletion.
- API05.6: Restore revision creates new revision and never restores prior approval; adoption of reconversion candidate explicit and preserves current work.
- API05.7: GET /conversion-results/{id}/markdown; immutable result independent from editable content.
- API05.8: POST /documents/{id}/comparisons with two explicit draft-version/revision/result operands; bounded deterministic text/structural diff, truncation indicated.
- API05.9: GET draft/revision /blocks and /mappings; stable logical block IDs and version-specific mapping records.
- API05.10: GET /documents/{id}/source/regions; many-to-many mapping to actual source regions.
- API05.11: Text offsets zero-based Unicode code points, inclusive start/exclusive end; displayed line/page one-based, machine page/slide/table-cell indices zero-based.
- API05.12: Normalized top-left bounding boxes [xmin,ymin,xmax,ymax], actual representation and rotation; no fabricated geometry.
- API05.13: Mapping provenance engine/deterministic/heuristic/user_confirmed distinct from validity valid/needs_reinspection/unmapped/not_applicable.
- API05.14: Manual confirmation/correction uses existing valid region, advances draft context, preserves history and invalidates dependencies as appropriate.
- API05.15: Immediately invalidate affected evidence on edits, reject obsolete async outputs; dependency-aware reinspection with conservative fallback, no AI on each edit.

## Consequences and verification

MDT01–MDT32 (32): conditional save, checkpoint, history, comparison, restore, candidate, source geometry and invalidation. See the formal design acceptance traceability and release gates. No execution results claimed. Cross-cutting identity, conditional mutation, durable admission, authorization and compatibility requirements apply. Exact schemas and implementation are subject to subsequent approved scope; Phase 6 security/reliability and benchmark-dependent inputs remain open.

# ADR-025 — Frontend integration and search

- **Status:** Accepted (owner approved A09.1–A09.15)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3](../core-domain-model-and-consistency-requirements.md), [Phase 2](../deployment-workload-and-operational-requirements.md), [Phase 1](../requirements-and-architectural-principles.md)

## Context and alternatives

Immutable accepted V0.9.0 (9.7/10, 69/69 deterministic, 40/40 browser suites and 25/25 matched pairs) is a visual/interaction baseline, not a production persistence model. Compare incremental refactor versus framework rewrites, polling versus SSE/WebSockets, PostgreSQL search versus standalone search or vector engine.

## Decision

- A09.1–A09.2: Keep buildless HTML/CSS/JavaScript initially with incremental explicit modules and feature/API boundaries, preserve visual components and CSS, lightweight type documentation/checks. Minimal build process only if qualified editor/rendering dependency requires; no React/Vue/Svelte rewrite. V0.9.0 tag and Pages unaffected.
- A09.3–A09.4: Backend authoritative for identity-linked documents, drafts/revisions, operations, review/approval, preferences, organization/history; WS after handover. Browser presentation state, transient cache/unsaved editor only. Same-origin native HTTP API client with versioned REST (/api/v1 conceptual), structured errors/auth handling/cancel/deadlines/correlation/safe retry. No browser direct remote service calls; detailed contracts Phase 5.
- A09.5: Adaptive consolidated polling when active, illustrative 2–3s visible interval to qualify 5s freshness; no active jobs suspend, hidden backoff, immediate refresh on return, stale indication on failure. Browser closure does not cancel job. SSE conditional, no WebSockets initially.
- A09.6–A09.7: Immediate responsive editing, debounced asynchronous saves, expected version/serialize or coalesce safely, distinguish acknowledged/unsaved/conflict and reject stale response overwrites. Flush pending edits before immutable verification/approval/delivery checkpoint. Cross-tab/device optimistic conflicts preserve local input; explicit resolution, no last-write-wins or collaboration engine. Existing editor first; CodeMirror conditional on qualified need.
- A09.8 (R04): Revision history reader, compare arbitrary revisions and applicable draft/initial output/candidate per DM05, conventional bounded text/inline/structural diff and side-by-side/unified view; restore as new revision, provenance, historical quality. Visual diff separate from authoritative R05.
- A09.9: Authorized source range retrieval, lazy render/thumbnail caches, visible neighboring pages, release resources, real overlay geometry. PDF.js candidate for precise coordination, native browser fallback when appropriate; qualified slide preview. No full 200 MB decode/load by default.
- A09.10–A09.12: Retain library search: whitespace terms AND across metadata/current saved Markdown, filters, tags/collections, stable sorts. History metadata search separate, no general historical body/binary/WS corpus or semantic retrieval. PostgreSQL-native literal queries and qualified indexes (pg_trgm candidate; short patterns may need fallback), Unicode-aware NFC, case-insensitive English and Chinese substring, literal punctuation/technical identifiers. No arbitrary regex/wildcard interpretation. FTS/segmentation only if evidence; no Elasticsearch/vector service.
- A09.13: Server-side pagination/light list payloads, on-demand content, debounced and superseded searches, all results/counts/suggestions and bulk operations strictly owner-scoped. Derived indexes rebuildable, current saved content searchable, explicit bounded selection and server revalidation; no hidden expansion after confirmation.
- A09.14: Server personal preferences, device-local presentation only; no sensitive persistent browser payload by default or offline editing commitment. Identity change clears old cache/in-flight presentation; unsaved input not misattributed. No automatic a2md-workspace-v3 prototype migration or trust in mock approval/receipt, optional separately designed explicit user-authored Markdown import without simulated evidence. Remove production prototype tools, replace mock WS, browser full-replacement backup/clear with authorized user export/lifecycle and operator backup.
- A09.15: Safe Markdown/HTML rendering, no arbitrary external resources, authorized binary routes, secrets not in JS, server auth independent of UI. W06 targets, Chrome/Edge Windows and macOS primary; preserve old accepted screenshots, adapt automated suites and real integration tests. FT01–FT26.

## Consequences and verification

Incremental evolution preserves accepted UI while PostgreSQL owns state and search. Editor/rendering versions, timing and bilingual query performance require data-driven qualification. Windows still unverified. Release artifacts and Pages pin must not change.

Acceptance: FT01–FT26 in the [Phase 4 acceptance catalog](../system-architecture-and-technology-selection.md#4-architectural-acceptance-catalog). No tests are claimed to have passed here. Implementation requires detailed contract and approved milestone scope.

# ADR-034 — Document library, search and lifecycle

- **Status:** Accepted (owner approved API08.1–API08.15)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 5 API and frontend integration design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md)

## Context and alternatives

Alternatives: single status field and ordinary CRUD deletion versus independent state dimensions and explicit protected lifecycle actions. Adopt latter with current-content search and frozen selection.

## Decision

- API08.1: GET /documents default active; include imported unconverted, exclude delivered/deleted terminal content; lightweight independent state dimensions.
- API08.2: GET /documents/{id} inspector with eligible actions; GET /documents/summary scoped counts and active collection shortcuts.
- API08.3: Search q whitespace AND across metadata/current saved Markdown; no binaries/historical bodies/WS corpus; search_match metadata_matched, markdown_required, matched_fields; exclude stale removed text.
- API08.4: Filters lifecycle, q, collection_id, uncategorized, repeated tag_id (AND), source_type, conversion_state, review_state, approval_state, delivery_state, source_available; sort_by/order/limit/cursor, proposed approved default 60, stable ID tie, null last, scope-bound cursor.
- API08.5: CRUD /collections, /tags: flat, one collection per document, many tags; trim/NFC, case-insensitive owner uniqueness, separate namespaces.
- API08.6: Rename stable ID, deletion unlinks all scopes rather than deleting docs; no Trash edits except global unlink cleanup; organization does not change revision, approval or retention.
- API08.7: GET/PATCH /documents/{id}/organization conditional ETag; nullable collection, replacement tag_ids when supplied.
- API08.8: POST /document-selections explicit IDs or matching filter, frozen owner-bound expiring set, cap 500 reject too broad (conversion/delivery 100).
- API08.9: POST /document-action-plans exact eligible subset and blocked counts; POST /document-bulk-actions, GET /document-bulk-actions/{id}; durable admission/idempotency, per-item revalidation and never expand selection; organization/lifecycle only, not approval.
- API08.10: GET/POST /documents/{id}/lifecycle separate ETag; actions archive/unarchive/trash/restore/extend/permanently_delete; no manual delivered transition.
- API08.11: Archive editable, inactivity exempt but quota charged; Trash read-only, restore to prior lifecycle and renew inactivity; unarchive renews; no content/approval changes.
- API08.12: Retention server time last meaningful activity: day 30 warning, 7d grace, day 37 Trash; actual Trash entry +23d warning +30d purge (normal days 60/67); no viewing/polling/organization renewal.
- API08.13: Persist required warning before transitions, delay if warning failed or protected; no read acknowledgment required, explicit extend available.
- API08.14: Permanent deletion only eligible Trash with confirmed plan/conditional idempotent action, 202 after logical deletion+durable cleanup; GET /document-deletions/{id}; immediately hidden, restricted minimal recovery markers, backup expiry independent.
- API08.15: Atomic lifecycle/operation compatibility; archive during conversion only if compatible, delivery freezes conflicts, active/uncertain work protected from Trash/delete; pins protect physical content. Never delete WS assets.

## Consequences and verification

LBT01–LBT34 (34): library, current search, scoping, organization, frozen selection, archive/Trash, warning, delete and operation races. See the formal design acceptance traceability and release gates. No execution results claimed. Cross-cutting identity, conditional mutation, durable admission, authorization and compatibility requirements apply. Exact schemas and implementation are subject to subsequent approved scope; Phase 6 security/reliability and benchmark-dependent inputs remain open.

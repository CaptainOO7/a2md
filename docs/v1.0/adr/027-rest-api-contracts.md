# ADR-027 — API conventions and contract principles

- **Status:** Accepted (owner approved API01.1–API01.12)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 5 API and frontend integration design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md)

## Context and alternatives

Alternatives: unversioned CRUD, RPC-only or resource-oriented REST. Adopt the latter with explicit domain actions; semantic invariants cannot be fully encoded in schemas.

## Decision

- API01.1: Versioned same-origin REST under /api/v1; resources and explicit domain actions, not direct database CRUD for workflows.
- API01.2: Opaque server-generated identifiers; identity and ownership come from trusted server context, never caller-selected owner IDs.
- API01.3: Use snake_case fields, lowercase enum values, ISO 8601 UTC timestamps and integer byte counts; explicit null when unknown.
- API01.4: Direct resource representations; 200 reads/updates, 201 creation, 202 only after durable asynchronous admission, 204 when no response body.
- API01.5: Structured problem-details errors with stable machine code and request_id; safe user-facing detail, no secrets or raw provider payloads.
- API01.6: 401 missing trusted identity, 403 forbidden, 404 hidden foreign resource; 409 domain conflict, 412 stale If-Match, 428 missing required precondition; 413/415/422/429/503 for limits, validation, admission and availability.
- API01.7: Owner- and operation-scoped idempotency keys, canonical effective request fingerprint and atomic admission; identical replay returns existing outcome, changed request conflicts.
- API01.8: Use ETag/If-Match or explicit expected domain context versions for conditional mutation; do not silently overwrite stale state.
- API01.9: Bounded cursor pagination, deterministic order and scope-bound opaque cursors; no unlimited list payloads.
- API01.10: Batch admission and results independently per item; explicit rejected items, no hidden expansion or rollback of successful independent items.
- API01.11: Separate durable async intent from external execution and result; cancellation is an action, never inferred from disconnected HTTP.
- API01.12: Version-controlled OpenAPI plus semantic contract tests; API contract is business meaning as well as shape.

## Consequences and verification

Contract checks (unnumbered): HTTP status/shape, owner isolation, conditional mutation, replay, pagination, batch admission, semantic OpenAPI validation. See the formal design acceptance traceability and release gates. No execution results claimed. Cross-cutting identity, conditional mutation, durable admission, authorization and compatibility requirements apply. Exact schemas and implementation are subject to subsequent approved scope; Phase 6 security/reliability and benchmark-dependent inputs remain open.

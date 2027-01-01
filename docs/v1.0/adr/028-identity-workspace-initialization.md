# ADR-028 — Identity and workspace initialization

- **Status:** Accepted (owner approved API02.1–API02.12)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 5 API and frontend integration design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md)

## Context and alternatives

Alternatives: separate login, automatic trust of browser identity, enterprise-backed identity. Use existing enterprise integration and private workspaces; exact trust/delegation Phase 6.

## Decision

- API02.1: Use trusted enterprise identity integration; no assumed OAuth flow, untrusted identity headers or separate login page.
- API02.2: Map stable non-reassignable enterprise subject to internal opaque employee ID; no employee identifier supplied by browser to select workspace.
- API02.3: POST /workspace/initialize with empty body, atomic just-in-time provisioning; 201 new, 200 existing.
- API02.4: GET /me read-only identity representation; GET /workspace lightweight personal summary.
- API02.5: Capabilities distinguish available, not_entitled, credential_required, credential_invalid, temporarily_unavailable and unknown.
- API02.6: Separate entitlement, credential validity and service availability; no chargeable probes for routine capability discovery or assumed key provisioning mechanism.
- API02.7: First authorized visit empty; no prototype fixtures or browser backup migration.
- API02.8: Resume last usable document only after owner/access/lifecycle validation; no automatic processing on startup.
- API02.9: Return bounded active-operation and unread summary; lazy detailed retrieval.
- API02.10: Identity failure: 401/403/503 according to cause; fail closed, preserve durable data and authorized jobs.
- API02.11: Bind requests and presentation to identity context; clear old cache on identity transition, preserve same-user unsaved memory on transient failure without exposing to another user.
- API02.12: No local registration/logout claims; operator entitlement distinct from ownership; no operator content access by default.

## Consequences and verification

IDT01–IDT18 (18): trusted identity, first visit, capabilities, resume, failure, switching identity and operator boundary. See the formal design acceptance traceability and release gates. No execution results claimed. Cross-cutting identity, conditional mutation, durable admission, authorization and compatibility requirements apply. Exact schemas and implementation are subject to subsequent approved scope; Phase 6 security/reliability and benchmark-dependent inputs remain open.

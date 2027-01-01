# ADR-037 — Enterprise identity and session security

- **Status:** Accepted (owner approved S01.1–S01.12)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 6 formal design](../security-privacy-reliability-and-operational-design.md), [Phase 5 API design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md)

## Context and alternatives

Prefer enterprise identity over duplicate accounts or independent SSO. Actual trust contract pending authorized internal discovery.

## Decision

- S01.1: Enterprise identity sole authentication authority; no independent accounts, passwords, registration or login.
- S01.2: Trusted backend identity adapter; verify actual gateway/REST/session propagation contract; never accept arbitrary browser identity headers or network location as proof.
- S01.3: Map stable non-reassignable enterprise subject to opaque internal employee ID; mutable name/email/department not ownership keys.
- S01.4: Authorized just-in-time identity and workspace provisioning atomic and repeatable; no full directory replication.
- S01.5: Explicit application entitlement; enterprise group/permission preferred, controlled pilot allowlist fallback.
- S01.6: Use existing verifiable enterprise session context where possible; minimal server-managed session only if required, no premature token protocol selection.
- S01.7: Bound identity freshness, check ownership and current entitlement for consequential operations, qualify expiration/revocation and dependency behavior; no arbitrary cache TTL.
- S01.8: Protected same-origin browser communication and session handling under corporate-approved transport (revised S05.3); protected cookies and CSRF where applicable; no sensitive persistent browser data.
- S01.9: Identity transition clears prior caches, previews, editor, requests and polling; reject obsolete responses. Same-user temporary outage may retain protected unsaved memory.
- S01.10: Durable jobs bind owner and authorized intent, not browser session; revalidate privileges before new external actions; revoked/disabled owner work suspended as necessary, safe reconciliation/cleanup protected.
- S01.11: Fail closed when identity invalid or unverifiable; distinguish 401/403 from unavailable provider; preserve durable data.
- S01.12: Offboarding revokes access separate from disposal, no automatic transfer or recycled-identifier inheritance; corporate policy and lifecycle safeguards apply.

## Consequences and verification

Identity discovery I01–I11; API02 IDT01–18: Stable principal, entitlement, session freshness, identity transition, offboarding, background authorization and fail-closed behavior. See the formal design for local functional versus production qualification gates. No tests are claimed to have passed. Exact technology/implementation choices and numerical limits remain subject to approved milestone scope and actual internal evidence.

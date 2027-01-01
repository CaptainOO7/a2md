# ADR-038 — Authorization and user isolation

- **Status:** Accepted (owner approved S02.1–S02.14)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 6 formal design](../security-privacy-reliability-and-operational-design.md), [Phase 5 API design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md)

## Context and alternatives

Compare shared collaboration ACLs, per-user deployment and private workspace model. Choose private owner isolation with application controls and qualified database RLS.

## Decision

- S02.1: Shared application/database/artifact infrastructure with private employee workspaces; no pre-delivery collaboration.
- S02.2: Simple role-based system privileges plus immutable owner and domain eligibility; no general ACL or separate policy service.
- S02.3: Separate employee, operator, execution worker, maintenance/backup and deployment/migration principals, least privilege.
- S02.4: Deny by default and authorize every protected request, including counts, metadata and artifact ranges.
- S02.5: Authoritative ownership of all private resources and owner-consistent relationships; no client-selected owner or mutable ownership.
- S02.6: Trusted API context, domain policy/relationship and transactional eligibility checks, owner-scoped repositories and storage.
- S02.7: PostgreSQL RLS defense in depth on eligible private tables before production; mandatory application filters, transaction-local trusted context, fail closed absent, no pool leakage, runtime roles not owner/BYPASSRLS, restricted scheduler/maintenance/migration/backup roles, qualify constraints and side channels.
- S02.8: Backend-authorized binary/source/thumbnail/image/range access; no static file directory or physical path disclosure.
- S02.9: Owner predicate before search, counts, pagination, selection, quotas and duplicate fingerprint lookup; no cross-owner signals or physical dedup; operator aggregates only.
- S02.10: Scheduler minimal cross-owner scheduling metadata, per-job trusted owner context and credentials, clear execution context before next job.
- S02.11: Independent provider authorization; no AI privilege escalation or arbitrary WS destination access.
- S02.12: Ordinary operator no employee content access or impersonation, forced approval/delivery; separately authorized purpose-limited audited exceptional recovery, host/DB privileged access acknowledged.
- S02.13: Ownership immutable throughout preparation; no sharing/transfer feature; WS independently owns permissions after delivery.
- S02.14: 401 unauthenticated, 403 forbidden, foreign/missing object 404 without existence or metadata leaks; 409 domain state, 412 stale version; redacted audit.

## Consequences and verification

AUT01–AUT50 (50): Owner and nested relation isolation, RLS/pool reuse, artifacts, search/fingerprint, per-job credentials, operator and provider boundaries. See the formal design for local functional versus production qualification gates. No tests are claimed to have passed. Exact technology/implementation choices and numerical limits remain subject to approved milestone scope and actual internal evidence.

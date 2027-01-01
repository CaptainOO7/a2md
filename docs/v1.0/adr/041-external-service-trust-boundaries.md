# ADR-041 — External service security and trust boundaries

- **Status:** Accepted (owner approved S05.1–S05.16, including revised S05.3)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 6 formal design](../security-privacy-reliability-and-operational-design.md), [Phase 5 API design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md)

## Context and alternatives

Owner explicitly approved revised S05.3 after discussing intranet network auditing. Corporate-managed security is not blanket application trust. No independent transport infrastructure required; internal HTTP is conditional on company policy.

## Decision

- S05.1: Each dependency distinct authenticated/authorized trust domain; internal network alone does not establish response or operation validity.
- S05.2: Reuse corporate-managed network access controls, required service destinations only; no direct browser credentials/API proxy, DB/static artifact access or general local parser network.
- S05.3: Revised owner-approved corporate transport policy: no independently managed CA/TLS/mTLS/network-audit infrastructure or service mesh. Localhost HTTP for controlled tests; internal HTTP only within explicitly security-team-approved boundary; retain HTTPS support and verify certificates where TLS used. Corporate approval of credential/content protection before production.
- S05.4: Deployment centrally configures service endpoints; user preferences only authorized resource IDs, never arbitrary endpoint URL paired with key.
- S05.5: Validate provider URLs, actual network destination and operation association, restrict redirects/default deny, no automatic propagation of headers/body to another origin.
- S05.6: Trusted identity adapter validates source, principal, request and freshness; identity does not authorize other services.
- S05.7: MinerU only required source/derivative/profile/correlation, no unrelated docs, AI/WS/DB credentials; qualify service credential and owner association.
- S05.8: Correlate durable local job, attempt, remote ID, source fingerprint, configuration, provider status and result manifest; hash integrity not proof of provider correctness; reject gaps/misassociation.
- S05.9: AI uses same employee's assigned key and requested capability, company authoritative privilege/accounting; a2md associates job/revision/run, minimizes evidence; verify actual key ownership contract.
- S05.10: WS independent per-employee destination and action permission, exact revision/package, no unrestricted shared credential assumption; qualify delegation or application account enforcement.
- S05.11: WS APIs only, no independent S3 access or permanent credentials; scoped temporary WS-issued transfer URL only if qualified and restricted.
- S05.12: Validate remote status, shape, association and actual domain completion independently; safe normalized errors.
- S05.13: Reconcile uncertain external submissions or usage before unsafe repeat; use supported idempotency, do not assume; local cleanup independent of remote delivery.
- S05.14: Separate service pools, bounds, deadlines, backpressure and credential vs service failure; numbers benchmark-dependent.
- S05.15: Minimize data sent and qualify remote retention/logging/cleanup; local deletion not proof remote erasure; WS permanent downstream authority.
- S05.16: Dependency-specific containment, reject unexpected endpoint/cert changes where applicable, retain work, reconcile before resumption; P0/manual independent.

## Consequences and verification

EST01–EST62 (62): Network/transport, approved endpoints and redirects, provider identity and correlation, WS authorization, uncertain effects, budgets and retention. See the formal design for local functional versus production qualification gates. No tests are claimed to have passed. Exact technology/implementation choices and numerical limits remain subject to approved milestone scope and actual internal evidence.

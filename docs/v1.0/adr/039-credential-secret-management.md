# ADR-039 — Credential and secret management

- **Status:** Accepted (owner approved S03.1–S03.16)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 6 formal design](../security-privacy-reliability-and-operational-design.md), [Phase 5 API design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md)

## Context and alternatives

Prefer reusing enterprise credential management, not application-managed key issuance. Manual individual provisioning is likely based on owner clarification; discovery must verify principal binding and storage policy.

## Decision

- S03.1: Classify identity, employee service, app service, infrastructure credentials and encryption keys by owner, purpose and consumers.
- S03.2: Use employee-specific AI key on shared text/VLM endpoint, no shared privileged fallback.
- S03.3: Enterprise-managed delegation/lookup if available; employee write-only provisioning qualified fallback, verify principal association; owner update indicates company assigns employee key to enter into applications and audits usage, not independently verified; manual provisioning likely.
- S03.4: Status/configure/replace/remove/validate only; no readback, transient write-only input if approved, never ordinary preferences or browser persistence.
- S03.5: Secret resolver abstraction; existing approved secret manager preferred, encrypted local repository only if policy permits and key custody qualified; no new cluster by default.
- S03.6: Qualified authenticated encryption and separately protected versioned root/key material; no secret alongside its decryption key, source or Git; host compromise remains risk.
- S03.7: Persist protected credential references and metadata, not plaintext in jobs, revisions, logs, exports.
- S03.8: Execution-time same-owner resolution, minimum practical plaintext lifetime and per-request headers; prevent cross-job/client leakage; no claim of guaranteed Python memory zeroization.
- S03.9: Distinct text/VLM capability and entitlement states, recheck admission/execution, no silent downgrade, P0/manual independent.
- S03.10: Prefer nonbillable principal, capability, expiry/validity introspection; configured key not proof of authority; explicit authorized bounded inference test only if needed.
- S03.11: Versioned atomic replacement; retain old only if safe and valid, never compromised/revoked fallback; queued jobs may use qualified same-principal replacement preserving frozen model/capability, reconcile uncertainty.
- S03.12: Distinguish local removal, provider revocation, offboarding; block newly unauthorized actions, preserve durable evidence and permitted reconciliation.
- S03.13: Separate service, purpose, environment and infrastructure roles; protected mounted secrets or approved manager, no source/image/fixture keys or unrestricted shared configuration.
- S03.14: Redact before telemetry; audit actor, reference, version, outcome and operation identifiers without raw headers or secrets.
- S03.15: Restore secure external references or qualified ciphertext and separately controlled key recovery/re-provisioning; no plaintext backup, no revived revoked keys, revalidate before execution; recovery qualification.
- S03.16: Credential-specific incident containment, owner/operator notification, provider revocation/rotation, usage review, reconciliation and replacement authorization.

## Consequences and verification

SEC01–SEC58 (58): Provisioning, key separation, runtime owner binding, capability, rotation/revocation, redaction, backup and incidents. See the formal design for local functional versus production qualification gates. No tests are claimed to have passed. Exact technology/implementation choices and numerical limits remain subject to approved milestone scope and actual internal evidence.

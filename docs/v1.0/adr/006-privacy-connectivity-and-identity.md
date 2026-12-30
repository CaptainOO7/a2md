# ADR-006 — Privacy, connectivity and identity

- **Status:** Accepted (owner decision D06)
- **Decision date:** 2026-12-30
- **Baseline:** [V1.0 requirements and architectural principles](../requirements-and-architectural-principles.md)

## Context

Target is an isolated intranet with an existing enterprise identity REST API capable of identifying site/service visitors. Employees have individual API keys for internal AI; text-only and multimodal services share one endpoint, but key privileges differ. No additional company-specific requirements identified at decision time.

## Decision

**D06.1–D06.6:** Intranet-only runtime, strict user isolation, preserve existing AI and WS privileges, administration without document-content access by default, exclude content and credentials from routine logs, no additional company-specific requirements currently identified.

**D06.7:** Reuse existing enterprise identity REST integration; no separate a2md login page or password account system. Backend must establish trusted identity before workspace access.

**D06.8:** Internal AI uses individual employee API keys; do not route ordinary users through a privileged shared key. Restricted multimodal access is optional and cannot be enabled by a2md privilege escalation.

## Alternatives considered

- Separate a2md login/account system: redundant and additional credential burden.
- Shared privileged AI credentials: could bypass service restrictions; rejected.
- Existing identity REST integration and user-specific service authorization: selected.

## Consequences

User identification and service authorization are separate. Identity API or AI authentication failure must not lead to unauthorized access; basic preparation must not depend on AI. Secure key handling for asynchronous operations requires detailed review. WS controls downstream privilege; internal endpoint is shared, not two separately selected providers.

## Follow-up / verification

Verify identity contract, trusted identity binding, revocation and service session behavior; API key handling and authorization enforcement; WS permission model; audit, backup and retention policy. No actual endpoint addresses/keys recorded.

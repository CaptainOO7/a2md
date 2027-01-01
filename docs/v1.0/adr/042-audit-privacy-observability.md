# ADR-042 — Audit privacy and observability

- **Status:** Accepted (owner approved S06.1–S06.6)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 6 formal design](../security-privacy-reliability-and-operational-design.md), [Phase 5 API design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md)

## Context and alternatives

Use Python logging and existing durable domain records instead of separate enterprise monitoring and audit platforms.

## Decision

- S06.1: Lightweight Python structured application/API/worker/integration/maintenance logs, correlation and rotation; no dedicated observability stack initially.
- S06.2: Authoritative domain records constitute business evidence; add minimal audit events only where insufficient, no duplicate event corpus or editor keystroke/navigation logging.
- S06.3: Redact secrets, raw document/Markdown, prompts/responses, sensitive links; opaque correlation and safe errors. No hidden corpus or deleted visible history resurrection.
- S06.4: Company authoritative key usage/quota; a2md records owner/job/model/outcome/duration and provided usage, unknown when absent; no billing platform.
- S06.5: Restricted lightweight system status, dependency health, queue, job and capacity diagnostics; no routine content access, advanced monitoring deferred.
- S06.6: Bounded configurable rolling diagnostics, domain records by lifecycle, lightweight history/recovery by approved policy; exact durations pending.

## Consequences and verification

Cross-cutting functional checks (unnumbered): Structured bounded logs, redaction, durable business evidence, owner-scoped usage, restricted status, retention. See the formal design for local functional versus production qualification gates. No tests are claimed to have passed. Exact technology/implementation choices and numerical limits remain subject to approved milestone scope and actual internal evidence.

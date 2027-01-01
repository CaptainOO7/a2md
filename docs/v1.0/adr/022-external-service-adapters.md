# ADR-022 — External service adapter architecture

- **Status:** Accepted (owner approved A06.1–A06.13)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3](../core-domain-model-and-consistency-requirements.md), [Phase 2](../deployment-workload-and-operational-requirements.md), [Phase 1](../requirements-and-architectural-principles.md)

## Context and alternatives

Direct calls couple domain behavior to remote APIs; generic integration frameworks/microservices add cost. Four independently operated logical dependency services need distinct semantics and failures.

## Decision

- A06.1–A06.3: Pragmatic Ports and Adapters, thin typed interfaces per identity, conversion, AI and WS capability. Shared HTTPX transport, process-local reusable clients, independent connection budgets, explicit connect/read/write/pool limits plus operation deadlines, stream large objects. Per-request credentials; no cookie/header leakage across users.
- A06.4: Trusted enterprise identity mapping via stable employee identifier; provision a local profile on first authorized visit, no independent login page, fail closed without trusted identity. Background execution cannot depend on browser being open; detailed trust/session/revocation design Phase 6.
- A06.5: Remote MinerU submit/inspect/retrieve/cancel/reconcile capability contract as actually supported; normalize results, retain version/configuration/evidence, reject malformed/incomplete results. Async preferred if available; bounded sync path when required.
- A06.6: One AI adapter for shared endpoint with capability-scoped employee credentials, text and multimodal entitlement checked at admission/execution. No shared privileged fallback or substitution. Validate structured advisory results, preserve provenance, P0/manual remain usable without AI. OpenAI protocol compatibility unverified.
- A06.7: WS authorized APIs only, destination permissions, authorized source access, attachment and note creation, conflict handling, package verification and reconciliation. Freeze delivery; durable receipt for complete selected package, no ordinary overwrite, no reverse sync, no direct S3 or downstream deletion.
- A06.8–A06.10: Distinguish service and per-user credentials, resolve protected references at execution, no plaintext keys in job payloads, logs, exports or Git. Persist operation intent, IDs, fingerprint/idempotency support and last confirmed state. Classify invalid input, auth/permission, rate limit, unavailability, network ambiguity and invalid results; A05 owns retries, not overlapping automatic retries. Unknown remote mutation requires reconciliation.
- A06.11–A06.13: Independent dependency pools/budgets, graceful degradation and lightweight cooldown if needed; individual credential failure not global outage. Allowlisted deployment endpoints, validate redirects/provider download locations, verify trusted TLS, bounded response/archive sizes, reject arbitrary URLs, sanitized telemetry. Offline unit/contract/fault-injection and authorized real integration tests IT01–IT20.

## Consequences and verification

Adapter API names are logical capabilities, not verified intranet endpoint contracts. Actual auth, schemas, limits, cancellation/idempotency and lookup capabilities depend on benchmarks; detailed security in Phase 6.

Acceptance: IT01–IT20 in the [Phase 4 acceptance catalog](../system-architecture-and-technology-selection.md#4-architectural-acceptance-catalog). No tests are claimed to have passed here. Implementation requires detailed contract and approved milestone scope.

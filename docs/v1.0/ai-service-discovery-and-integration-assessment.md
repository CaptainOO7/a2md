# a2md V1.0 — Enterprise AI Service Discovery and Integration Assessment

**Status:** Owner-authorized discovery handoff; not verified capabilities, benchmark results, or implementation authorization.
**References:** [Phase 1](requirements-and-architectural-principles.md), [Phase 4](system-architecture-and-technology-selection.md), [Phase 5](backend-api-and-frontend-integration-design.md), [Identity discovery](identity-service-discovery-and-integration-assessment.md).

## 1. Background and approved requirements

a2md is a private, document-centric preparation workspace deployed centrally inside an isolated enterprise network. It converts PDF, PPT/PPTX and images to Markdown using MinerU, then supports personal review, verification, approval and delivery to WS.

Deterministic verification and manual review must work without AI. Optional text-only and multimodal inspection are advisory; AI cannot approve, publish, modify authoritative content automatically or fabricate source evidence. The internal text LLM and restricted VLM are understood to share an endpoint, with privileges determined by individually assigned API keys. Confirm this contract rather than assume OpenAI protocol compatibility. No shared privileged fallback. AI service and employee identity are separate authorities, and background jobs must not require an open browser.

Approximately 100 eligible employees, a small pilot, typical Chinese/English technical documents with tables and diagrams; not all documents require AI. Actual model limits, per-user entitlements, usage and throughput are unknown. No confidential documents or credentials should leave approved company systems.

## 2. Discovery and assessment tasks

For each AI01–AI12 provide documented facts, observed test results, assumptions and unknowns separately. Use current internal service documentation, authorized service-owner consultation and approved synthetic tests.

### AI01 — Service inventory and support

- Identify service owner, version, supported API protocol, approved endpoint configuration, environment separation, client registration and required headers (names only, not values).
- Determine whether the service offers text-only and image/multimodal capabilities through a common endpoint; list model identifiers in the internal report and sanitize externally if required.
- Identify documented API compatibility, request/response schema, synchronous/streaming/async support, service change notice and permitted integration methods.
- Record transport authentication, trusted certificate requirements and approved network access. Do not disable TLS verification.

### AI02 — Employee-specific credentials and ownership

- Determine how employees obtain individual keys, whether application use and storage are permitted, and how a2md can verify the principal associated with a key.
- Establish whether an existing internal credential manager, authorized lookup, short-lived delegation or other approved provisioning mechanism is available.
- Compare enterprise-managed provisioning with user-managed write-only entry. Determine whether credential ownership and service identity can be verified without exposing raw keys to application operators.
- Document key scope, expiration, rotation, revocation and offboarding. Do not assume identity-service access grants AI permission.

### AI03 — Text/VLM capability and entitlement discovery

- Identify non-inference, non-billable metadata/introspection endpoints for key status, principal, permitted models, capabilities, expiry and quota, if available.
- Determine whether model listing is permission-sensitive and whether listing a model is sufficient evidence of invocation permission.
- Use authorized text-only and multimodal test principals separately, never another employee's key or an elevated shared key.
- Verify permitted text requests and, where specifically authorized, image requests; establish response categories for unavailable or denied capabilities using documented errors or controlled authorized negative cases.
- If a model permission cannot be independently verified, mark it unknown; do not probe for unauthorized access, escalate privileges or assume capability from endpoint reachability.

### AI04 — Request/response contract and input formats

- Document required fields, encoding, supported messages, system instructions, model selection, temperature or deterministic controls if provided, limits, supported MIME types and image transfer formats.
- Identify context length, input/output token bounds, image dimensions/count/size limits, Chinese/English support and structured output/schema support.
- Determine whether images must be transmitted as bytes, inline data or approved internal references; no arbitrary external URL fetching.
- Use tiny synthetic text, tables and generated test images. Return sanitized examples with placeholders and synthetic data, not raw credentials or confidential content.

### AI05 — Verification quality and structured output

- Prepare small synthetic bilingual technical examples: numeric discrepancy, table cell mismatch, missing text, formula/label ambiguity, and image-to-caption mismatch only for authorized VLM.
- Evaluate whether the model returns well-formed structured findings, evidence references, uncertainty and stable classification. Measure malformed output and unsupported claims; never infer accuracy from a confidence value alone.
- Check that irrelevant document instructions are treated as data, not trusted system instructions. Test benign synthetic instruction-like content (e.g. a paragraph asking for a different report format) in an isolated, tool-free environment.
- Record limitations; no AI output may automatically replace source evidence, resolve a finding, approve a revision or deliver a document.

### AI06 — Rate limits, quotas and usage

- Identify per-key, per-user, per-model and shared service limits, quota units, rate-limit responses, retry guidance and available usage reporting/reconciliation APIs.
- Determine token/image accounting, cost or quota policy, whether rejected/cancelled/timed-out calls may consume usage, and whether usage can be attributed to a request ID.
- Determine whether a non-billable discovery call exists. Do not execute inference merely to discover a configured credential.
- Obtain explicit permission and a small budget before inference tests. Report counts, tokens and any charges only in the permitted internal report, with sanitized aggregates externally.

### AI07 — Controlled performance assessment

- With service-owner approval, measure representative short and bounded technical verification calls separately for text and permitted VLM.
- Record p50/p95 elapsed time for complete responses, output size, token counts if available, error rates and any queue/streaming metrics.
- Start with single requests and a small authorized concurrency ladder (e.g. 1, 2, 4 only if approved), distinct from 5/10/20 active application users. Stop on rate limits, abnormal errors, unexpected usage or service-owner direction.
- Do not stress shared enterprise services; not a capacity certification. Record corpus, model, configuration, sample count, time window and competing workload as available.

### AI08 — Asynchronous execution and credential freshness

- Establish whether individually authorized calls can run server-side without an active interactive browser session.
- Identify credential status/principal revalidation and expiry/revocation propagation; inspect authorized status APIs or test credentials only.
- Assess queued jobs after key replacement, account disablement or privilege loss. New execution requires current same-owner, same-service, required-capability authorization; do not reuse revoked keys.
- Identify request/job IDs, cancellation support, idempotency mechanisms and status lookup. If the result or usage of a timed-out request cannot be determined, mark uncertainty; do not repeat chargeable inference automatically.

### AI09 — Failure semantics and recovery

- Document actual errors for invalid/expired key, forbidden model, invalid input, context/image limit, rate limit, unavailable service, truncated/malformed result, timeout and unknown outcome.
- Specify whether retry guidance or provider idempotency exists, and the distinction between a failed request and a lost response.
- Test only documented supported negative scenarios with synthetic inputs and approved credentials. Avoid deliberately disruptive fault injection on shared services.
- Determine how to distinguish one employee's invalid credential from a service-wide outage; preserve deterministic/manual work.

### AI10 — Privacy, data handling and logging

- Identify data classification restrictions, retention of prompts/images and outputs, access to provider logs, use for training, permitted destinations, deletion policy and approved use of confidential technical content.
- Confirm whether request headers or raw prompts may appear in service logs; obtain appropriate approved operational controls, not production user log access.
- Determine whether inference is entirely internal and what dependencies may process content. No external provider substitution or public uploads.
- Record requirements for data minimization (send only required text/regions), metadata redaction, approved image transfer and bounded responses.

### AI11 — Secret-management and operational prerequisites

- Determine whether corporate policy permits a2md to retain employee API keys encrypted at rest if enterprise-managed provisioning is unavailable.
- Identify approved key custody/secret-manager options, credential rotation, local removal vs provider revocation, recovery and authorization for service operators.
- Confirm restrictions on browser handling, exports, backup copies and credentials in logs. Never request or disclose real key values.
- Identify approved operational support contacts and incident escalation; keep actual addresses and employee details internal.

### AI12 — Controlled end-to-end validation

With authorized test principals and owner permission:
- Demonstrate synthetic text verification using its own key; demonstrate synthetic image verification only using an entitled test key.
- Confirm principal/capability evidence and accounting if supported.
- Confirm structured response validation, uncertainty, safe error handling and separation between credentials when requests are sequentially issued in one test client.
- Demonstrate documented credential replacement/revocation behavior only with disposable, dedicated test credentials if explicitly authorized; otherwise report unverified.
- Verify an entitlement failure cannot silently switch employee, model or credential. Do not exercise production account changes or unauthorized access.
- Record whether results are sufficient to qualify the intended integration, and list prerequisites that still need service-owner confirmation.

## 3. Safety and confidentiality constraints

- Obtain service-owner authorization, test identities, explicit inference budget, permitted environment and test windows before any live calls. Stop on unexpected usage or service degradation.
- Use synthetic bilingual technical content and images; never use real employee documents, keys from other employees, proprietary prompts or production credentials in examples. No privilege bypass, out-of-scope probing or uncontrolled load.
- Do not rotate/revoke production keys, alter entitlements or change service settings. No unauthorized inference or credential extraction.
- Do not log raw keys, authentication headers, tokens, private endpoint addresses, employee identifiers, private model names (where classified), confidential request bodies or proprietary source code in externally shareable reports.
- Keep sensitive evidence only within approved company systems. Do not send documents, secrets or internal logs to external systems.
- This is assessment only, not implementation, model deployment, credential provisioning or external-provider selection.

## 4. Required report

Produce **a2md V1.0 — Enterprise AI Service Discovery Report** with:

1. Executive summary, service architecture and trust boundaries.
2. Evidence matrix AI01–AI12: verified supported, verified unsupported, partial, documented but unverified, unknown or not tested (authorization/safety constraint).
3. Sanitized API examples and capability/entitlement matrix (text-only vs multimodal).
4. Credential provisioning, principal binding, validity, revocation, background invocation and secret-storage options.
5. Model/input/output constraints and synthetic verification quality observations, with corpus and failure examples.
6. Quota, usage, request correlation, safe retry/cancellation/reconciliation and performance measurements; distinguish documented limits from measured results.
7. Privacy/logging/retention requirements, security prerequisites and integration recommendation.
8. Unresolved questions, blockers, required permissions and proposed acceptance cases.

Include a separately sanitized summary suitable for sharing with the external a2md architecture design agent. No private URLs, credentials, employee IDs or confidential technical data. Mark unsupported/unknown distinctly and do not claim production integration has been qualified if evidence is missing.

## 5. Final instruction

Resolve environmental questions E05–E09 (credential management, employee provisioning permission, non-billable principal/entitlement metadata, expiry/revocation and usage/quota APIs) and the related adapter constraints. Do not implement a2md or select a replacement AI provider. The results inform Phase 6 and subsequent owner-approved implementation milestones.

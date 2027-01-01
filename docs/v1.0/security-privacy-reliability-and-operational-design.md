# a2md V1.0 — Security, Privacy, Reliability and Operational Design

**Status:** Owner-approved Phase 6, S01–S08 (93 decisions).  
**Decision date:** 2027-01-01  
**Scope:** Functional security, privacy, operations and recovery architecture; not implementation authorization or test results.  
**References:** [Phase 1](requirements-and-architectural-principles.md), [Phase 2](deployment-workload-and-operational-requirements.md), [Phase 3](core-domain-model-and-consistency-requirements.md), [Phase 4](system-architecture-and-technology-selection.md), [Phase 5](backend-api-and-frontend-integration-design.md).

## 1. Baseline, implementation priority and scope amendments

Individual private document preparation (Import → Convert → Review → Verify → Approve → Deliver); WS owns delivered knowledge and collaboration. a2md does not implement independent employee login, enterprise security infrastructure or corporate AI billing. Employee isolation, immutable source, acknowledged edit durability, revision-bound approval, required selected package confirmation, uncertain-operation reconciliation and independent cleanup remain essential functional invariants.

**Owner-confirmed localhost-first strategy:** initial implementation and testing on a single local host, Lenovo T14 reference (i5-10310U, 32 GB RAM, 512 GB nominal SSD). Local HTTP is permitted for controlled testing; use synthetic data/test credentials until real integrations are authorized. Python/FastAPI, PostgreSQL, managed artifacts and durable local worker per Phase 4. Centralized isolated intranet production for eligible employees remains the objective, not replaced by per-employee localhost deployment. No GPU/inference hosting requirement. Production CPU/RAM/storage and global concurrency remain benchmark-dependent.

**Revised S05.3 (owner-approved):** delegate network and transport security to corporate infrastructure; no independently managed TLS/CA, mTLS, network monitoring platform or service mesh. Internal HTTP allowed where explicitly approved by corporate security policy; retain HTTPS compatibility and certificate validation when used. Network auditing alone is not a guarantee of confidentiality, integrity or endpoint trust. Confirm corporate protection of employee keys, sensitive document transfers and identity before production. Amend the transport assumptions in S01.8, S04.15, A10.4 and API10 accordingly; application authorization, owner isolation, secret handling and response checks remain mandatory. Deployment controls under S05.2 reuse corporate mechanisms; no independent network stack.

**AI credential clarification:** owner reports that company assigns a key associated with an employee, employee enters it into the relevant agent/application, and company audits usage. This is owner-provided environmental information, not verified provider contract. Manual write-only provisioning is likely; qualify principal association, permission to store, expiry/revocation and non-billable introspection; no a2md key issuance, billing platform or privileged fallback.

**Functionality first, production hardening before production:** implement core data/authorization and safety invariants with their features; do not require enterprise-monitoring, custom certificates, advanced security or production infrastructure before local vertical-slice acceptance. Independent backup, scanner/protected storage, qualified identity, real adapters, corporate security policy and recovery are production qualification gates, not waived. No real secrets/confidential data in unqualified local fixtures. Exact implementation sequence Phase 7.

Public documentation is sanitized. No private addresses, credentials, employee identities or nonpublic test results. Preserve V0.9.0 immutable release commit `97f8692373cb1e001d10f4d57698067f5354fa81` and pinned Pages; no code or release changes.

## 2. Approved decision register

| Area | Topic | Approved range | ADR |
|---|---|---|---|
| S01 | Enterprise identity and session security | S01.1–S01.12 | [ADR-37](adr/037-enterprise-identity-session-security.md) |
| S02 | Authorization and user isolation | S02.1–S02.14 | [ADR-38](adr/038-authorization-user-isolation.md) |
| S03 | Credential and secret management | S03.1–S03.16 | [ADR-39](adr/039-credential-secret-management.md) |
| S04 | Document, artifact and application security | S04.1–S04.18 | [ADR-40](adr/040-document-artifact-application-security.md) |
| S05 | External service security and trust boundaries | S05.1–S05.16 | [ADR-41](adr/041-external-service-trust-boundaries.md) |
| S06 | Audit privacy and observability | S06.1–S06.6 | [ADR-42](adr/042-audit-privacy-observability.md) |
| S07 | Reliability backup and disaster recovery | S07.1–S07.6 | [ADR-43](adr/043-reliability-backup-recovery.md) |
| S08 | Essential security validation and production readiness | S08.1–S08.5 | [ADR-44](adr/044-security-validation-production-readiness.md) |

## 3. Approved decisions

### S01 — Enterprise identity and session security

Prefer enterprise identity over duplicate accounts or independent SSO. Actual trust contract pending authorized internal discovery.

- **S01.1** — Enterprise identity sole authentication authority; no independent accounts, passwords, registration or login.
- **S01.2** — Trusted backend identity adapter; verify actual gateway/REST/session propagation contract; never accept arbitrary browser identity headers or network location as proof.
- **S01.3** — Map stable non-reassignable enterprise subject to opaque internal employee ID; mutable name/email/department not ownership keys.
- **S01.4** — Authorized just-in-time identity and workspace provisioning atomic and repeatable; no full directory replication.
- **S01.5** — Explicit application entitlement; enterprise group/permission preferred, controlled pilot allowlist fallback.
- **S01.6** — Use existing verifiable enterprise session context where possible; minimal server-managed session only if required, no premature token protocol selection.
- **S01.7** — Bound identity freshness, check ownership and current entitlement for consequential operations, qualify expiration/revocation and dependency behavior; no arbitrary cache TTL.
- **S01.8** — Protected same-origin browser communication and session handling under corporate-approved transport (revised S05.3); protected cookies and CSRF where applicable; no sensitive persistent browser data.
- **S01.9** — Identity transition clears prior caches, previews, editor, requests and polling; reject obsolete responses. Same-user temporary outage may retain protected unsaved memory.
- **S01.10** — Durable jobs bind owner and authorized intent, not browser session; revalidate privileges before new external actions; revoked/disabled owner work suspended as necessary, safe reconciliation/cleanup protected.
- **S01.11** — Fail closed when identity invalid or unverifiable; distinguish 401/403 from unavailable provider; preserve durable data.
- **S01.12** — Offboarding revokes access separate from disposal, no automatic transfer or recycled-identifier inheritance; corporate policy and lifecycle safeguards apply.

### S02 — Authorization and user isolation

Compare shared collaboration ACLs, per-user deployment and private workspace model. Choose private owner isolation with application controls and qualified database RLS.

- **S02.1** — Shared application/database/artifact infrastructure with private employee workspaces; no pre-delivery collaboration.
- **S02.2** — Simple role-based system privileges plus immutable owner and domain eligibility; no general ACL or separate policy service.
- **S02.3** — Separate employee, operator, execution worker, maintenance/backup and deployment/migration principals, least privilege.
- **S02.4** — Deny by default and authorize every protected request, including counts, metadata and artifact ranges.
- **S02.5** — Authoritative ownership of all private resources and owner-consistent relationships; no client-selected owner or mutable ownership.
- **S02.6** — Trusted API context, domain policy/relationship and transactional eligibility checks, owner-scoped repositories and storage.
- **S02.7** — PostgreSQL RLS defense in depth on eligible private tables before production; mandatory application filters, transaction-local trusted context, fail closed absent, no pool leakage, runtime roles not owner/BYPASSRLS, restricted scheduler/maintenance/migration/backup roles, qualify constraints and side channels.
- **S02.8** — Backend-authorized binary/source/thumbnail/image/range access; no static file directory or physical path disclosure.
- **S02.9** — Owner predicate before search, counts, pagination, selection, quotas and duplicate fingerprint lookup; no cross-owner signals or physical dedup; operator aggregates only.
- **S02.10** — Scheduler minimal cross-owner scheduling metadata, per-job trusted owner context and credentials, clear execution context before next job.
- **S02.11** — Independent provider authorization; no AI privilege escalation or arbitrary WS destination access.
- **S02.12** — Ordinary operator no employee content access or impersonation, forced approval/delivery; separately authorized purpose-limited audited exceptional recovery, host/DB privileged access acknowledged.
- **S02.13** — Ownership immutable throughout preparation; no sharing/transfer feature; WS independently owns permissions after delivery.
- **S02.14** — 401 unauthenticated, 403 forbidden, foreign/missing object 404 without existence or metadata leaks; 409 domain state, 412 stale version; redacted audit.

### S03 — Credential and secret management

Prefer reusing enterprise credential management, not application-managed key issuance. Manual individual provisioning is likely based on owner clarification; discovery must verify principal binding and storage policy.

- **S03.1** — Classify identity, employee service, app service, infrastructure credentials and encryption keys by owner, purpose and consumers.
- **S03.2** — Use employee-specific AI key on shared text/VLM endpoint, no shared privileged fallback.
- **S03.3** — Enterprise-managed delegation/lookup if available; employee write-only provisioning qualified fallback, verify principal association; owner update indicates company assigns employee key to enter into applications and audits usage, not independently verified; manual provisioning likely.
- **S03.4** — Status/configure/replace/remove/validate only; no readback, transient write-only input if approved, never ordinary preferences or browser persistence.
- **S03.5** — Secret resolver abstraction; existing approved secret manager preferred, encrypted local repository only if policy permits and key custody qualified; no new cluster by default.
- **S03.6** — Qualified authenticated encryption and separately protected versioned root/key material; no secret alongside its decryption key, source or Git; host compromise remains risk.
- **S03.7** — Persist protected credential references and metadata, not plaintext in jobs, revisions, logs, exports.
- **S03.8** — Execution-time same-owner resolution, minimum practical plaintext lifetime and per-request headers; prevent cross-job/client leakage; no claim of guaranteed Python memory zeroization.
- **S03.9** — Distinct text/VLM capability and entitlement states, recheck admission/execution, no silent downgrade, P0/manual independent.
- **S03.10** — Prefer nonbillable principal, capability, expiry/validity introspection; configured key not proof of authority; explicit authorized bounded inference test only if needed.
- **S03.11** — Versioned atomic replacement; retain old only if safe and valid, never compromised/revoked fallback; queued jobs may use qualified same-principal replacement preserving frozen model/capability, reconcile uncertainty.
- **S03.12** — Distinguish local removal, provider revocation, offboarding; block newly unauthorized actions, preserve durable evidence and permitted reconciliation.
- **S03.13** — Separate service, purpose, environment and infrastructure roles; protected mounted secrets or approved manager, no source/image/fixture keys or unrestricted shared configuration.
- **S03.14** — Redact before telemetry; audit actor, reference, version, outcome and operation identifiers without raw headers or secrets.
- **S03.15** — Restore secure external references or qualified ciphertext and separately controlled key recovery/re-provisioning; no plaintext backup, no revived revoked keys, revalidate before execution; recovery qualification.
- **S03.16** — Credential-specific incident containment, owner/operator notification, provider revocation/rotation, usage review, reconciliation and replacement authorization.

### S04 — Document, artifact and application security

Preserve fidelity without granting executable privileges. Malware screening, renderer, parser mechanism, storage protection and corporate data policies need qualification.

- **S04.1** — Treat imported documents, derivatives, provider packages and model content as untrusted throughout processing.
- **S04.2** — Explicit supported format allowlist, actual signatures/structure/size, not filename/MIME alone; qualified PDF/PPT/PPTX/raster formats; encrypted requires unlocked copy, no executables/general archives/macro-enabled format expansion.
- **S04.3** — Protected staging and qualified malware screening before production; hold if required screening unavailable/inconclusive, reject/quarantine suspicious input, bounded quarantine and no ordinary bypass, no external public scanning.
- **S04.4** — Layered byte, expanded-entry, image pixel, CPU/RAM/time, temporary and result limits; approved 200 MB/1000-page source envelope distinct from actual MinerU request/chunk limits, no silent truncation.
- **S04.5** — Generated storage IDs, bounded normalized display names, no untrusted paths/overwrite, immutable original bytes and fingerprint.
- **S04.6** — Restrict local parser/preview/normalization subprocess or container to required inputs, temporary workspace, resource and filesystem limits, no keys or unrelated data; network denied by default.
- **S04.7** — Disable document scripting, macros, embedded actions, external templates/media fetching; visible-slide scope and explicit unsupported preview, preserve originals.
- **S04.8** — Bound and validate result extraction, paths, entries, types and manifest; no symlinks/hardlinks, traversal, overwrite or unexpected recursive archives; publish only complete associated results.
- **S04.9** — Qualified constrained viewer or safe derivative; no raw arbitrary document execution in privileged origin; lazy previews, separate preview failure from conversion success.
- **S04.10** — Controlled Markdown parser/rendering, raw HTML off by default, sanitize HTML, safe DOM sinks, approved URI/renderers; retain editable content.
- **S04.11** — Managed authorized assets; no arbitrary automatic URL fetching, safe explicit links, resolve WS assets; disclose unsafe or unsupported references.
- **S04.12** — Treat document instructions as data in tool-free purpose-limited AI inspection; no credentials, shell, network, approval, delivery or mutation capability.
- **S04.13** — Minimize text/image scope; validate schema, output bounds, source/revision and block relationships, reject obsolete/nonexistent evidence, disclose hidden-text ambiguity; no automatic approval.
- **S04.14** — Typed and bounded API input, parameterized queries, allowed filter/sort choices, managed paths, CSRF/version/authorization checks.
- **S04.15** — Owner access, restricted roles/storage/temp, company-approved at-rest and transport protection; qualify volume encryption rather than custom per-file crypto; actual corporate policy pending.
- **S04.16** — Validate selected WS package, authorized attachments and managed refs; block quarantined/unsafe content, disclose representation limitations and reapprove material changes; qualify WS protections.
- **S04.17** — Production browser hardening (CSP, MIME, frames, appropriate cache and session controls, redacted errors, maintained pinned dependencies); no public CDN dependence.
- **S04.18** — Contain security failure to affected operation, preserve acknowledged work and P0/manual, actionable safe diagnostics and controlled exceptional release.

### S05 — External service security and trust boundaries

Owner explicitly approved revised S05.3 after discussing intranet network auditing. Corporate-managed security is not blanket application trust. No independent transport infrastructure required; internal HTTP is conditional on company policy.

- **S05.1** — Each dependency distinct authenticated/authorized trust domain; internal network alone does not establish response or operation validity.
- **S05.2** — Reuse corporate-managed network access controls, required service destinations only; no direct browser credentials/API proxy, DB/static artifact access or general local parser network.
- **S05.3** — Revised owner-approved corporate transport policy: no independently managed CA/TLS/mTLS/network-audit infrastructure or service mesh. Localhost HTTP for controlled tests; internal HTTP only within explicitly security-team-approved boundary; retain HTTPS support and verify certificates where TLS used. Corporate approval of credential/content protection before production.
- **S05.4** — Deployment centrally configures service endpoints; user preferences only authorized resource IDs, never arbitrary endpoint URL paired with key.
- **S05.5** — Validate provider URLs, actual network destination and operation association, restrict redirects/default deny, no automatic propagation of headers/body to another origin.
- **S05.6** — Trusted identity adapter validates source, principal, request and freshness; identity does not authorize other services.
- **S05.7** — MinerU only required source/derivative/profile/correlation, no unrelated docs, AI/WS/DB credentials; qualify service credential and owner association.
- **S05.8** — Correlate durable local job, attempt, remote ID, source fingerprint, configuration, provider status and result manifest; hash integrity not proof of provider correctness; reject gaps/misassociation.
- **S05.9** — AI uses same employee's assigned key and requested capability, company authoritative privilege/accounting; a2md associates job/revision/run, minimizes evidence; verify actual key ownership contract.
- **S05.10** — WS independent per-employee destination and action permission, exact revision/package, no unrestricted shared credential assumption; qualify delegation or application account enforcement.
- **S05.11** — WS APIs only, no independent S3 access or permanent credentials; scoped temporary WS-issued transfer URL only if qualified and restricted.
- **S05.12** — Validate remote status, shape, association and actual domain completion independently; safe normalized errors.
- **S05.13** — Reconcile uncertain external submissions or usage before unsafe repeat; use supported idempotency, do not assume; local cleanup independent of remote delivery.
- **S05.14** — Separate service pools, bounds, deadlines, backpressure and credential vs service failure; numbers benchmark-dependent.
- **S05.15** — Minimize data sent and qualify remote retention/logging/cleanup; local deletion not proof remote erasure; WS permanent downstream authority.
- **S05.16** — Dependency-specific containment, reject unexpected endpoint/cert changes where applicable, retain work, reconcile before resumption; P0/manual independent.

### S06 — Audit privacy and observability

Use Python logging and existing durable domain records instead of separate enterprise monitoring and audit platforms.

- **S06.1** — Lightweight Python structured application/API/worker/integration/maintenance logs, correlation and rotation; no dedicated observability stack initially.
- **S06.2** — Authoritative domain records constitute business evidence; add minimal audit events only where insufficient, no duplicate event corpus or editor keystroke/navigation logging.
- **S06.3** — Redact secrets, raw document/Markdown, prompts/responses, sensitive links; opaque correlation and safe errors. No hidden corpus or deleted visible history resurrection.
- **S06.4** — Company authoritative key usage/quota; a2md records owner/job/model/outcome/duration and provided usage, unknown when absent; no billing platform.
- **S06.5** — Restricted lightweight system status, dependency health, queue, job and capacity diagnostics; no routine content access, advanced monitoring deferred.
- **S06.6** — Bounded configurable rolling diagnostics, domain records by lifecycle, lightweight history/recovery by approved policy; exact durations pending.

### S07 — Reliability backup and disaster recovery

Local functional recovery and production disaster recovery are distinct. No independent backup currently available; production blocked until provisioned and demonstrated.

- **S07.1** — PostgreSQL durable operation intent, claim, execute, persist, recover/reconcile for conversion, verification, delivery, cleanup; no separate broker.
- **S07.2** — Routine restart/browser closure/network/worker/dependency interruption preserves acknowledged work, jobs and reconciliation; P0/manual continue where authorized.
- **S07.3** — Consistent database and referenced artifacts, staged publication, recoverable cleanup and coordinated recovery.
- **S07.4** — Localhost implement coordinated DB/artifact backup and restore; primary-host backup useful for development only, independent storage needed for disaster recovery.
- **S07.5** — Keep 4h disaster RPO, 4h RTO, 14-day retention, measured independent backup and restore/reconciliation before production; defer production storage qualification, no plaintext secret backup.
- **S07.6** — Single-host initially; no automatic failover, K8s/distributed DB/object store/cross-site replication or complex DR orchestration.

### S08 — Essential security validation and production readiness

Functionality-first localhost initial implementation on test host; corporate centralized production objective unchanged. No elaborate security platform. Essential functional safeguards are not deferred.

- **S08.1** — Essential safeguards accompany features: ownership, artifact/credential isolation, bounded processing, safe rendering, revision approval and confirmed delivery.
- **S08.2** — Progress local deterministic synthetic fixtures to real DB/artifact/worker integration, authorized internal service qualification, restricted production pilot; no production mock auth/failure tools.
- **S08.3** — Concise risk register and requirement-traceable tests for cross-user access, credential misattribution, loss, duplicate publication, unsafe processing/rendering; broader corporate assessment before production.
- **S08.4** — Separate local functional milestone acceptance from pilot/production gates; no implication local acceptance demonstrates production readiness.
- **S08.5** — Track deferred production requirements: corporate transport/network approval, production host, credential/key custody, scanner, quotas, independent backup/restoration, service throughput, operator roles and authorized pilot; defer qualification not cancellation.

## 4. Responsibility and trust boundaries

| Authority | Responsibility |
|---|---|
| Corporate identity | Verified employee identity and application/group entitlements where supported |
| Corporate security/infrastructure | Network access, transport and certificate policy, network monitoring; production approval |
| Company AI | Individual key issuance, principal, model privilege and usage/quota enforcement |
| MinerU | Authorized conversion execution; actual capability and retention contract |
| WS | Downstream authorization, document collaboration and API-mediated storage |
| a2md | Owner-scoped domain, safe content handling, credential resolution, adapter validation, durable intent and result attribution, personal quality confirmation, selected-package handover and local cleanup |
| Operator | Restricted aggregate diagnostics, approved maintenance; no default cross-owner content access |

Never use identity verification as a substitute for resource or provider authorization. Per-job trusted owner context and guarded transaction-local database scope; RLS is defense in depth, not a substitute for application checks or protection against privileged host compromise. No independent WS S3 access; qualified WS-issued scoped transfer only. Logs and audit records must not retain raw secrets, content or regenerate deleted visible history.

## 5. Functional reliability and acceptance traceability

All scenarios are planned. Numbered S02–S05 catalogs total 244 scenario identifiers; S01 and streamlined S06–S08 use cross-cutting checks, not invented counts. Overlaps with Phase 3–5 tests are expected. No measured pass claims.

| Decision group | Acceptance catalog | Coverage |
|---|---|---|
| S01 | Identity discovery I01–I11; API02 IDT01–18 | Stable principal, entitlement, session freshness, identity transition, offboarding, background authorization and fail-closed behavior. |
| S02 | AUT01–AUT50 (50) | Owner and nested relation isolation, RLS/pool reuse, artifacts, search/fingerprint, per-job credentials, operator and provider boundaries. |
| S03 | SEC01–SEC58 (58) | Provisioning, key separation, runtime owner binding, capability, rotation/revocation, redaction, backup and incidents. |
| S04 | DST01–DST74 (74) | Format/security staging, resource bounds, parser isolation, archive integrity, source and Markdown rendering, prompt injection, API validation and package security. |
| S05 | EST01–EST62 (62) | Network/transport, approved endpoints and redirects, provider identity and correlation, WS authorization, uncertain effects, budgets and retention. |
| S06 | Cross-cutting functional checks (unnumbered) | Structured bounded logs, redaction, durable business evidence, owner-scoped usage, restricted status, retention. |
| S07 | Cross-cutting functional checks (unnumbered) | Browser closure, worker/API restart, partial effects, DB/artifact consistency, local restore and production independent recovery. |
| S08 | Cross-cutting release checks (unnumbered) | Two-user, credentials, persistence, safe rendering, duplicate publication, staged environments and deferred production checklist. |

### Essential risk register

| Risk | Required verification |
|---|---|
| Cross-owner exposure | Two distinct test owners; direct IDs, nested relations, search/counts/cursors, fingerprints, artifacts, jobs and notifications; pool/worker context |
| Misattributed credential or privilege | Same-owner key resolution, text vs VLM, revoked/invalid key, no privileged fallback, redacted telemetry |
| Acknowledged data loss | Browser closure/restart, staging and DB/artifact consistency, checkpoint, interrupted save, safe cleanup and coordinated restore |
| Duplicate remote effects | Lost response, remote status lookup, idempotency/reconciliation, frozen package, no blind retry or overwrite |
| Unsafe processing | Type/structure, expansion and resource limits, protected paths, sandbox and safe previews, malware-screening production qualification |
| Executable content / misleading AI | Safe Markdown/DOM, managed assets, no arbitrary URL fetching; tool-free AI, schema/evidence validation, explicit human approval |
| Production recovery exposure | Protected independent backups, restore in restricted environment, reconcile deletions/confirmed deliveries/uncertain effects and credentials before resume |

### Gate separation

- **Local functional milestone:** approved vertical slice, deterministic tests, actual local persistence/worker, synthetic two-owner checks, acknowledged state survives routine restart, controlled error/recovery paths, authorized real adapter qualification as needed for that slice. No claim of production readiness. Use test identity and controlled fixtures; no production credentials or confidential corpora in unqualified environments.
- **Pilot:** qualified complete core workflow with authorized actual identity and external services, appropriate corporation-approved transport/data handling, operator roles and production safeguards for real employee content, controlled access, qualified performance and recovery.
- **Production:** owner authorization; mandatory independent backup and tested restoration/reconciliation (4h disaster RPO/RTO, 14d retention), qualified scanner, protected storage/credentials, capacity and throughput, retention and no blockers. W06 99.5% objective; 5/10/20 active users and interactive targets unchanged. Chrome/Edge Windows/macOS required; other browser and actual screen reader tests deferred as approved. No automatic HA requirement. No production until mandatory requirements satisfied.

The existing test platform's nominal disk/RAM is not a measured production sizing result. Local backup on primary SSD is development recovery only; independent production backup storage has not been provisioned. Restore does not automatically re-enable revoked credentials or resurrect disposed working content; reconcile first. Corporate transport policy does not waive essential protection for secrets/data; no unapproved production HTTP deployment.

## 6. Internal discovery and remaining decision inputs

- [MinerU benchmark](mineru-service-capability-and-performance-benchmark.md): actual service limits, throughput, format/schema/output, shared capacity, result retention and processing amplification. Product import target (200 MB/1000 pages/slides) distinct from provider request size; automatic splitting feasibility and limits must be recorded as a qualified design, no silent truncation.
- [WS benchmark](ws-service-capability-and-integration-benchmark.md): actual destination authorization, content/asset APIs, partial/uncertain operation semantics, receipt and retention.
- [Identity discovery](identity-service-discovery-and-integration-assessment.md), I01–I11, E01–E04: stable subject, trusted context, entitlement/pilot, disablement/revocation, session/availability and delegation.
- [AI discovery](ai-service-discovery-and-integration-assessment.md), AI01–AI12, E05–E09: credential management, permitted provisioning, principal/entitlement metadata, key lifetime and usage/quota, actual request/result contracts and retention.
- E10–E12: approved malware scanning, data classification and disk/volume encryption; E13–E15: corporate transport/gateway and network approval, remote temporary-document and AI retention. Do not assume unverified company services exist.
- Benchmark-dependent capacities, operator assignments, precise log/notification retention, alerts, recovery evidence and security-test implementation remain open. Corporate security team owns network/transport and production approvals, not application ownership enforcement.

Phase 7 defines incremental implementation scope, milestone dependencies, evidence and owner gates. This document does not authorize coding, select new dependencies, provision services or claim any V1.0 tests executed.

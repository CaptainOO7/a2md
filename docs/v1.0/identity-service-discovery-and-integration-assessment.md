# a2md V1.0 — Enterprise Identity Service Discovery and Integration Assessment

**Status:** Approved discovery handoff for authorized internal assessment; not verified service capability or implementation authorization.  
**References:** [Phase 1 requirements](requirements-and-architectural-principles.md), [Phase 5 API design](backend-api-and-frontend-integration-design.md).

## 1. Background

a2md is a centrally deployed document intelligence workspace designed to transform PDF, PowerPoint and image documents into structured Markdown, with integrated review, verification, approval and delivery to the enterprise documentation system (WS).

a2md will operate within an isolated company intranet.

The company already provides an enterprise identity system and a REST API capable of identifying employees visiting internal applications. a2md must integrate with this existing infrastructure rather than implement independent employee accounts or a separate login page.

## 2. Approved architectural requirements

- Enterprise identity is the sole employee authentication authority.
- Employee workspaces and documents are private and independently owned.
- Each employee has a stable internal a2md user ID.
- Workspace provisioning occurs upon the first authorized visit.
- Approximately 100 employees are expected to be eligible.
- Initial deployment is restricted to a small pilot group.
- Background conversion and delivery jobs can continue after the browser is closed, subject to authorization and safe execution policy.
- Employee-specific AI credentials and WS permissions remain separate from a2md authentication.
- Application operators must not automatically gain access to employee documents.
- Identity verification failures must not result in unauthorized access.

## 3. Discovery objectives

Determine whether the existing identity service can satisfy these requirements. Investigate the following areas.

### I01 — Service description and documentation

Identify:

- Identity service purpose and ownership.
- Available REST API documentation.
- API version and compatibility policy.
- Supported integration mechanisms for internal applications.
- Application registration requirements.
- Required network and infrastructure configurations.

Distinguish documented facts from observed behavior and unverified assumptions.

### I02 — Employee identity resolution

Determine:

- How the service identifies the employee visiting an application.
- Whether it relies on a trusted gateway, enterprise session, token, cookie, network context or another mechanism.
- What information a2md must provide to resolve the current employee.
- Whether identity resolution can occur entirely within the application backend.
- How the application verifies that identity information is authentic.
- Whether direct browser-supplied identity values can be distinguished from trusted identity assertions.

Do not assume that a supplied employee ID alone establishes authentication.

### I03 — Stable employee identifier

Determine whether the service provides an identifier that is:

- Unique across employees.
- Stable during employment.
- Independent of display name and email changes.
- Independent of organizational transfers.
- Not reassigned to a different employee after departure.

Identify the available identity attributes and their intended meanings. Return a sanitized example response containing synthetic values only.

### I04 — Application entitlement and pilot access

Investigate whether the enterprise identity system supports:

- Application-specific access permissions.
- Employee groups.
- Application operator or administrator entitlements.
- Temporary access grants.
- Revocation of application access.
- Restricted pilot-user groups.

Determine how these permissions can be queried or validated by a2md. If these features are unavailable, document the limitations.

### I05 — Session and identity freshness

Investigate:

- Enterprise session lifetime.
- Identity assertion or token expiration.
- Session renewal mechanisms.
- Session invalidation behavior.
- Whether identity must be resolved for every request.
- Whether identity caching is permitted.
- Recommended maximum cache lifetime.
- Whether the service provides revocation notifications or requires polling.

Determine whether a2md requires its own application session or can rely directly on a validated enterprise session context.

### I06 — Employee account status and offboarding

Determine whether the service can distinguish:

- Active employee.
- Temporarily disabled employee.
- Departed employee.
- Expired session.
- Revoked application access.
- Unknown employee.
- Temporarily unavailable identity service.

Investigate how quickly changes in account status become observable.

### I07 — Background execution and delegation

Determine whether the identity service provides mechanisms suitable for asynchronous background operations.

Relevant scenarios:

- An employee submits a conversion batch and closes the browser.
- An enterprise session expires while a conversion job is running.
- An employee's application entitlement is revoked while jobs remain queued.
- An employee account is disabled before delivery to WS.
- A worker needs to verify the status of the employee who originally submitted an operation.

Identify any service-supported methods of checking employee status without relying on an active browser session. Do not attempt to reuse or bypass expired credentials.

### I08 — Transport and trust boundaries

Investigate:

- HTTPS and internal certificate requirements.
- Trusted gateway requirements.
- Authentication requirements for the identity REST API itself.
- Application-specific credentials, where applicable.
- Whether direct access to the application backend can bypass enterprise identity enforcement.
- Approved methods of propagating verified user context.
- Restrictions on cross-origin access.

Determine what controls are already provided by enterprise infrastructure and what controls a2md must implement.

### I09 — Error handling and availability

Document reported behavior for:

- Invalid identity context.
- Expired enterprise session.
- Unauthorized application access.
- Disabled employee.
- Malformed requests.
- Rate limiting.
- Network timeout.
- Identity service unavailability.

Record actual response codes and sanitized response structures where authorized.

### I10 — Controlled performance assessment

Subject to service-owner permission:

- Measure typical identity resolution latency.
- Measure p50 and p95 latency.
- Evaluate 1, 5, 10 and 20 concurrent test requests or sessions within approved limits.
- Determine documented rate limits.
- Assess whether per-request identity resolution is practical.
- Assess whether bounded identity caching is necessary.

Use a small authorized test workload. Do not conduct uncontrolled stress testing against shared enterprise infrastructure.

### I11 — Controlled security validation

Use authorized test accounts and synthetic data in a permitted environment.

Verify where supported:

- Two different users resolve to different stable identities.
- Repeated resolution of the same user returns the same stable identity.
- A changed display name does not change the stable identifier.
- Invalid or expired identity context is rejected.
- Unauthorized application access is rejected.
- User switching does not reuse the previous identity.
- Revocation is observable within the documented validity period.
- Identity service failure is distinguishable from invalid identity.
- Untrusted client-supplied identity information is not accepted as a verified identity.

If a scenario cannot be safely or legitimately tested, mark it unverified instead of attempting to bypass controls.

## 4. Safety and confidentiality constraints

- Obtain appropriate internal authorization before running tests.
- Use dedicated test accounts where available.
- Do not access real employee documents.
- Do not modify production employee identities or permissions.
- Do not disable production accounts to test revocation.
- Do not attempt to discover or exploit unauthorized access paths.
- Do not disclose credentials, tokens, private endpoint addresses, actual employee identifiers or proprietary source code in the externally shareable report.
- Retain sensitive technical evidence exclusively within approved company systems.

## 5. Required report structure

Produce a report titled:

**a2md V1.0 — Enterprise Identity Service Discovery Report**

Include:

1. Executive summary.
2. Verified service capabilities.
3. Identity trust and request-flow diagram.
4. Sanitized request and response schemas.
5. Stable employee identifier assessment.
6. Application entitlement and pilot support.
7. Session lifetime and revocation behavior.
8. Background execution implications.
9. Security controls and infrastructure prerequisites.
10. Performance measurements.
11. Controlled validation results.
12. Known limitations and unresolved questions.
13. Recommended a2md integration approach.

For each I01–I11 discovery item, provide one of:

- Verified and supported.
- Verified but unsupported.
- Partially supported.
- Documented but not independently verified.
- Unknown.
- Not tested because of authorization or safety constraints.

Include a sanitized summary suitable for sharing with the external a2md architecture design agent.

## 6. Final instruction

This task is identity-service discovery and integration assessment only.

Do not implement a2md, select replacement authentication infrastructure or modify the existing corporate identity system.

The findings will be used to finalize the detailed identity adapter, authorization, credential management and security acceptance contracts during subsequent a2md design and implementation phases.

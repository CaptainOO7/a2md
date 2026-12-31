# a2md V1.0 — WS Service Capability and Integration Benchmark

**Status:** Approved assessment scope (DM08.15); execution and results pending.  
**Audience:** Internal agent with authorized WS access. Copy this entire Markdown document as the task context.  
**Date:** 2026-12-31  
**Related:** [Core domain model](core-domain-model-and-consistency-requirements.md), [Phase 2 requirements](deployment-workload-and-operational-requirements.md), [MinerU benchmark](mineru-service-capability-and-performance-benchmark.md).

## 1. Mission and boundaries

Investigate the actual deployed enterprise documentation service (WS) through authorized interfaces and determine whether a2md can safely hand over a fixed Markdown revision, required assets, and optionally the source original (default included). WS is authoritative after confirmed handover; no reverse synchronization. A2md must not access the internal object store directly or overwrite unrelated existing documents. Do not implement a2md or change WS production configuration.

Do not assume any Feishu-compatible API merely from UI similarities. Identify the actual supported API/version, authorization model and service-owner limits. Use approved documentation and observed requests; do not bypass authorization, forge identity, discover secrets, or use another employee's credentials. Obtain explicit permission for writes, load, simulated faults and cleanup, using an isolated test destination and synthetic/non-confidential files only. Stop if shared users are affected, rate limits are exceeded, permission boundaries become unclear, or a write cannot safely be reconciled. No confidential document bodies, URLs/IDs identifying internal resources, API keys, cookies, tokens, raw headers, or internal hostnames in the public repository. Retain raw evidence internally under company policy; return sanitized results with stable opaque test IDs.

## 2. Requirements to validate

Planning envelope, not measured throughput: 100–500 documents/day; typical source 10–50 MB, 20–100 pages/slides, target 200 MB/1,000 pages/slides, batch up to 100; Chinese and English technical documents with tables and diagrams. Delivery is independently scheduled (default one per employee), and must preserve interactive responsiveness. W06 5/10/20 active app users is not WS upload concurrency. Establish an authorized WS-specific safe load ceiling before any test. For retry/cleanup use stable correlation IDs and record exact outcomes. Distinguish document publication from transfer of binaries, and verified local handover from remote acknowledgement.

## 3. Test preparation and evidence

- Obtain WS service owner approval, permitted service docs/API version, test environment, allowed operations and quotas/rate limits. Establish cleanup permission and test identities A/B (separate authorized accounts and isolated destinations); do not impersonate them or export credentials. If only one authorized identity is available report two-user checks NOT TESTED.
- Create manifest of synthetic fixtures: plain bilingual Markdown; headings, lists, code, equations, escaped characters, unicode filenames; tables (including wide, multiline and special characters); images (PNG/JPEG), repeated asset references, caption/link, large/many assets; original PDF/PPTX/PPT/image (valid benign files). Include source sizes 10/50/100/200 MB when authorized, and representative 20/100/1,000 page/slide cases; vary size and pages separately. Use valid generated files, not arbitrary padded corrupt files. Record byte sizes and cryptographic fingerprints; record client resources and network conditions. Test explicit Markdown-only handover and default original attachment. A fake document URL is not evidence of publication.
- For each test record ID, prerequisites, timestamp, API operation (redacted), fixture ID/size, request correlation, observed status/latency, remote object counts/IDs (opaque), observed metadata/links, expected vs actual, verdict PASS/PARTIAL/FAIL/NOT SUPPORTED/NOT TESTED, limitations and evidence reference. Preserve the sanitized result manifest; don't report unknown behavior as success.
- Baseline latency with a single request, then repeat representative healthy cases at least 3 times; for latency percentiles report sample count and raw aggregate, not p95 on tiny sample as reliable. Log total elapsed time and transfer throughput separately from remote processing, retries, stage wait and client resources. Capture median/p95 where sample size permits. Do not use live production documents.

## 4. Capability and fault matrix

| ID | Test | Procedure and pass evidence |
|---|---|---|
| WS01 | API discovery and identity | Identify documented authentication, API versions, supported note/attachment endpoints, delegated user identity and token expiry/refresh, permitted service operations. Verify that action attribution matches the visiting employee; no broader service credential privilege. Record unavailable fields. |
| WS02 | Destinations and permissions | List allowed workspace/folder destinations with stable IDs; test permitted create and denied create using authorized test accounts. Change permission between discovery and execution (with owner consent); request must respect latest ACL. No leakage across A/B. |
| WS03 | Basic note publication | Create test note with a unique correlation marker and title; query note ID, durable URL, destination and content representation; open with permitted account. Repeat read; test rename/move stability if authorized. Record whether native Markdown or another representation is required. |
| WS04 | Markdown fidelity | Publish fixture with bilingual headings, lists, tables, equations, links, code, images and special characters; compare semantic structure/rendered note against expected fixture; check exported/queryable content if supported. Enumerate unsupported constructs, transformation fidelity and manual review evidence. No automatic acceptance of silently lost content. |
| WS05 | Original attachment transfer | Upload valid PDF/PPT/PPTX/images via WS API only; cover approved 10/50/100/200 MB sizes and representative page counts. Verify returned identifiers, association with note and authorized retrieval, byte/hash if downloadable. Determine upload cap, filename encoding, MIME rules, quotas and error behavior. Markdown-only option omits original but retains required assets. |
| WS06 | Embedded assets | Upload PNG/JPEG and repeated references; construct durable WS-native references; confirm rendered accessibility without temporary a2md paths/token URLs. Record association semantics, asset limits, access policy and whether repeated reference reuse works within same delivery. |
| WS07 | Resumable transfer | Where supported, interrupt a permitted large upload at a controlled point, query multipart/resume and complete; compare bytes/hash. Otherwise document safe full retry, staging lifetime, cleanup and bandwidth cost. No destructive fault injection on shared infrastructure. |
| WS08 | Idempotency and naming conflicts | Repeat the same logical creation request with documented idempotency/correlation key; observe number of notes/assets. Try separate logical deliveries with same title, choose unique name/destination; verify no overwrite. Record scope, expiration, supported query and duplicate detection. Never mutate an unrelated note. |
| WS09 | Ambiguous asset outcome | Simulate local timeout/lost response AFTER test upload acceptance using an approved harness or discard response locally. Find remote object by safe correlation or confirmed ID; resume without unnecessary duplicates. If not reconcilable mark limitation and require manual resolution. |
| WS10 | Ambiguous publication / recovery | Simulate response loss after note creation, and local receipt persistence failure; recover note via correlation or stable ID, query complete package and reconstruct receipt. Demonstrate no second note for same logical delivery. Do not automatically retry when uncertain. |
| WS11 | Partial failure and staging | Create permitted staging assets before a controlled publication failure. Determine whether WS supports atomic publish, draft, finalize, abandon, orphan query and authorized cleanup. Reuse confirmed staged assets where safe. No deletion of published notes as cancellation. Test only removal of owned test artifacts explicitly permitted by owner. |
| WS12 | Concurrent modification and authorization change | Verify revision/ETag or equivalent version precondition if available. Simulate test note edited by authorized collaborator; stale same-job recovery update must not overwrite newer data. Test permission loss and token expiry mid-job. If not supported, restrict to read/reconcile/manual resolution. |
| WS13 | Complete selected package and integrity | For default original and explicit Markdown-only cases confirm note ID/destination, all required assets, original if selected, correct reference mapping and access, supported integrity checks. Record exact evidence adequate for durable handover. Capture limitations separately; do not infer all references work from HTTP 2xx. |
| WS14 | Performance, rate limits and concurrency | With service-owner written scope, test typical payloads singly, then approved low concurrency levels e.g. 1/2/4 only if permitted. Ramp gradually with pauses; measure per-stage throughput/latency, 429/retry-after/error rates, quotas, competing service impact and client/network utilization. Stop on rate-limiting or degradation, do not force higher load. Recommend safe global/upload concurrency with headroom; do not extrapolate unsupported capacity or require 100 parallel uploads. |
| WS15 | History and downstream lifecycle | Verify stable note lookup after rename/move and visibility when user loses access or test note removed (authorized only). Distinguish missing, denied and temporary service failure. Confirm no reverse sync or automatic recreation. Validate a2md can retain only lightweight reference metadata. |

## 5. Required deliverables

1. Capability matrix with actual API family, supported operations, limitations, auth attribution, permissions, limits, idempotency and queries; redacted evidence.
2. Fixture manifest with size, page count, expected structures, asset count, hashes; sanitized fidelity assessment and known transformations/limitations.
3. Performance table for each allowed workload (samples, concurrency, per-stage timings, total p50/p95 where meaningful, errors, bytes/s, rate limits) and conservative operating envelope, with evidence rather than speculative production sizing.
4. Failure/recovery table: remote objects before/after, duplicate count, ambiguity resolution, safe retry policy, cleanup result. Inventory abandoned staged objects and either clean with permission or report owner/IDs internally.
5. Proposed adapter capability contract (not implementation): identity, destination discovery, upload, publication, lookup, permission checks, staging, retry/reconciliation, receipt validation, required transformations; explicitly identify unsupported cases and manual fallback.
6. Report gates and unresolved risks, recommended options, owner decisions needed, and sanitized summary sufficient for architecture Phase 4/5. Keep detailed sensitive logs inside the intranet. No direct publication of internal findings to GitHub/Gitee without owner review.

## 6. Acceptance gates

- **Mandatory:** trusted user attribution and least privilege; supported note publication and durable note identity; required asset delivery and usable references; support for selected original attachment, or explicitly documented size limitation requiring owner scope decision; safe confirmation/reconciliation contract; no automatic overwrite; local data preserved until complete handover.
- **Conditional:** 200 MB/1,000-page target, rich Markdown fidelity, resumable upload, native idempotency and staging. Explicitly report failures; they are not waived. For unsupported idempotency, bounded manual reconciliation may be acceptable only with owner-approved recovery policy; uncontrolled duplicate creation is not acceptable.
- **Performance:** quantify service-safe sustained throughput and latency within approved load scope. If insufficient or untested, recommend pilot limit and next test, not unverified SLA.
- **Production blocker:** missing trusted identity/authorization, required reference fidelity, or inability to safely confirm/reconcile an uncertain handover. Escalate to owner; do not select workaround that compromises ownership or deletes local content early.

## 7. Return report template

- Environment label (sanitized), date/time, service/API version, test scope and permissions.
- Verdict by WS01–WS15 and requirement coverage.
- Evidence-backed capability and performance tables.
- Known unsupported features, test limitations, cleanup inventory and blockers.
- Recommended delivery sequence, retries, idempotency/reconciliation policy and safe capacity.
- Required owner decisions, further tests, production-readiness conclusion (PASS / CONDITIONAL / BLOCKED / NOT ASSESSED).

This document is an instruction handoff, not measured WS behavior. Do not perform implementation or promote test results into approved architectural decisions without owner review.

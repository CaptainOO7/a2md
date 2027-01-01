# ADR-024 — Verification and quality assurance

- **Status:** Accepted (owner approved A08.1–A08.15)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3](../core-domain-model-and-consistency-requirements.md), [Phase 2](../deployment-workload-and-operational-requirements.md), [Phase 1](../requirements-and-architectural-principles.md)

## Context and alternatives

Conversion success, verification, review and personal approval are independent. Compare provider confidence only, deterministic-only, AI-only, layered verification and human review. Preserve DM05–DM07; R05 requires correct dependency-aware reuse, not full invalidation or Markdown-line-only heuristics.

## Decision

- A08.1–A08.3: P0 deterministic local checks, P1 text-model semantic inspection, P2 authorized visual inspection, independent human review. P1/P2 optional and not mandatory sequential stages. Lightweight Python typed rule registry; completeness, Markdown, asset, table, numeric/text comparisons when suitable independently available source evidence, mapping and provider diagnostics. Stable rule ID/version, applicability, evidence, dependencies, severity and level; versioned config, never retroactively mutate history.
- A08.4–A08.5: Durable jobs bound to committed immutable revision; concurrent editing permitted, only compatible results can apply to newer content. Primary semantic block identity, document/section and reliable cell/span scopes, not line numbers.
- A08.6–A08.7: Targeted text or visual evidence/context, structured responses validated against known evidence/scope; record prompt/model/config/input provenance, untrusted document content not instructions, no automatic corrections. Text alone cannot prove visual fidelity; no invented confidence or geometry. Employee-specific entitlement and credential enforced, no privileged fallback.
- A08.8–A08.9: Persistent evidence-linked finding ID, rule/version, level, revision, scope, severity (high/medium/low/info independent of confidence), observed content, optional correction, validity and human disposition history. Applicable check coverage: passed, finding, unassessed, stale, not applicable, execution failed. No fabricated overall accuracy score.
- A08.10–A08.11 (R05): Dependency-aware result-level invalidation, not blanket document or edited-line invalidation. Persist dependency descriptors/fingerprints for logical content/version, structure/context, source mapping/evidence, artifacts and rule/config. Compare deterministic parsed structure/logical IDs/fingerprints; retain a prior result only if all dependencies compatible, new content unassessed, removed scope retired, moved/changed context invalidates dependent checks; map/rule change invalidates applicable evidence. Conservative section/document fallback on ambiguous identity/dependency; avoid false reuse. No general semantic dependency graph or ML change detector.
- A08.12: Lightweight debounced local checks/change detection, durable P0 at initial result/checkpoints/request; deeper P1/P2 explicitly requested, targeted reinspection expands dependencies safely or full inspection on request. No AI invocation per keystroke.
- A08.13–A08.14: Human confirm/correct/accept/dismiss/reopen decisions preserved; editing marks affected evidence stale, new inspection needed to claim verified resolution, carry forward decisions only where still valid. Review completion independent of coverage, personal approval revision/quality-bound, reconfirm materially changed findings, approved soft gate; no AI/bulk approval or implicit approval on delivery.
- A08.15: Independent resource budgets, bounded scope and response sizes, deadlines, cancellation/recovery through A05, safe retry/reconcile including uncertain token consumption, sanitized logs. No separate verification service/agent runtime/vector infrastructure. QT01–QT24.

## Consequences and verification

R05 is architecturally specified, not implemented. Rule-specific dependencies must be tested, including change races and conservative fallback. P0 and manual workflow remain available despite model outage or restricted entitlement; automated checks do not prove correctness.

Acceptance: QT01–QT24 in the [Phase 4 acceptance catalog](../system-architecture-and-technology-selection.md#4-architectural-acceptance-catalog). No tests are claimed to have passed here. Implementation requires detailed contract and approved milestone scope.

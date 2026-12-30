# ADR-003 — User and collaboration model

- **Status:** Accepted (owner decision D03)
- **Decision date:** 2026-12-30
- **Baseline:** [V1.0 requirements and architectural principles](../requirements-and-architectural-principles.md)

## Context

A2md serves individual employees; upstream collaboration is not needed and WS already supports collaboration and access control.

## Decision

**D03.1–D03.5:** Independent personal workspaces in a centralized multi-user system. Preparation, review and personal approval are individual activities. Documents are private; no upstream invitations, shared team spaces or cross-user editing. WS controls downstream permissions and collaboration. Backend authorization is required for all operations. Cross-user duplicate discovery is prohibited (ADR-004).

## Alternatives considered

- Independent personal workspaces: selected; satisfies actual workflow.
- Selective document sharing: unnecessary permission and concurrency complexity.
- Shared team workspaces: unjustified ownership and governance expansion.

## Consequences

Personal approval is not a formal organizational approval, nor a grant of WS privileges. Infrastructure is shared but user data and history are not. No assumption of administrative document-content access.

## Follow-up / verification

Test access by different users, including guessed IDs, search, history and jobs. Define user departure/account recovery and operational administration in later design.

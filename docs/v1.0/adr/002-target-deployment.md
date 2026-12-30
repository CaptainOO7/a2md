# ADR-002 — Target deployment

- **Status:** Accepted (owner decision D02)
- **Decision date:** 2026-12-30
- **Baseline:** [V1.0 requirements and architectural principles](../requirements-and-architectural-principles.md)

## Context

The target organization operates an isolated intranet, enterprise identity infrastructure, a dedicated MinerU REST service and WS.

## Decision

**D02:** Centrally deploy a2md for company-wide browser access, independently administered from MinerU and WS. Normal runtime must not require public internet access. Reuse existing enterprise identity; details refined in ADR-006. Chrome and Edge remain primary.

## Alternatives considered

- Personal installations: avoid central dependencies but distribute maintenance and configuration.
- Departmental instances: stronger physical separation but duplicate operations without a confirmed requirement.
- Centralized enterprise instance: selected; logical user isolation is mandatory.

## Consequences

Centralization is not a mandate for a single physical server or microservices. Existing shared infrastructure can be used through authorized interfaces; no direct WS object-storage access. Maintain pinned prototype demo and distribution mirror.

## Follow-up / verification

Confirm workload, service availability, network boundaries, Windows testing plan, and deployment/operational requirements. Do not select stack yet.

# ADR-008 — Document identity and ownership

- **Status:** Accepted (owner decision DM01)
- **Decision date:** 2026-12-31
- **Baseline:** [Phase 3 domain model](../core-domain-model-and-consistency-requirements.md), [Phase 1](../requirements-and-architectural-principles.md), [Phase 2](../deployment-workload-and-operational-requirements.md)

## Context and alternatives

Filename-only identity is unreliable; global deduplication risks disclosure; treating every attempt as a document loses continuity. Separate source and preparation identities.

## Decision

- DM01.1–DM01.6: Separate immutable user-scoped source identity (content fingerprint) from stable managed document identity. Same-user reimport of an unfinished source offers resume; successful historical deliveries offer WS links and explicit reprocessing. Explicit reprocessing after delivery creates a new managed document linked to the same source identity. Reconversion while preparing creates a new conversion job/attempt under the existing document, without overwriting edits. Changed bytes define a new source regardless of filename; same bytes with renamed filename remain the same source. All lookups, history, artifacts and operations are strictly owner-scoped; another employee's identical upload is irrelevant and undisclosed.

## Consequences and verification

Validate ownership and immutability through cross-entity acceptance tests. No specific persistence technology selected.

 
Further details and remaining evidence gates are recorded in the [Phase 3 requirements](../core-domain-model-and-consistency-requirements.md). Approval does not authorize implementation.

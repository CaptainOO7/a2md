# ADR-049 — Repository versioning and release management

- **Status:** Accepted (owner approved P05.1–P05.12)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 7 formal design](../incremental-implementation-roadmap-and-acceptance-strategy.md), [Architecture index](../README.md), [Milestone register](../implementation-milestone-register.md).

## Context and alternatives

Existing one-way distribution supports annotated version refs; preserve released assets and publish only accepted milestones.

## Decision

- P05.1: GitHub authoritative, Gitee automatic one-way main/release ref mirror; local MacBook development, x240 deployment.
- P05.2: Preserve immutable V0.9.0 and historical tags and Pages pin; continue same repository from approved main.
- P05.3: Milestone feature branches (feat/v1.0-m0-foundation etc.), use smaller PRs if needed, accepted main.
- P05.4: Scope-approved branch, tests, PR evidence, owner merge authorization, verify mirror; material architecture changes require ADR approval.
- P05.5: Annotated immutable prerelease tags v1.0.0-m0 through m5, v1.0.0-rc.1 at M6 (increment RC as needed), final v1.0.0 after M7 enterprise qualification; never replace release refs; existing sync requires annotated tags.
- P05.6: Release scope, exact commit/tag, test results, real integrations/limitations, screenshots, migrations/recovery and owner acceptance; distinguish home vs enterprise.
- P05.7: Light CI for dependency lock/static/backend/API/frontend and persistence as introduced; ordinary checks not dependent on home or company credentials; live calls explicit, Docker build M6.
- P05.8: Alembic version-controlled migrations, supported upgrades preserve data, destructive changes review and backup, schema-aware rollback/recovery.
- P05.9: Public repo sanitized; no private addresses, credentials, actual data, raw diagnostics, database/artifacts/backups; ignored local config and safe fixtures.
- P05.10: M6 Dockerfile, Compose/template, persistent volumes, migration and installation/recovery docs and artifact integrity; locally build verified x240 target, no public image distribution required.
- P05.11: M7 authorized transfer: versioned source/archive, lock, offline image bundle, checksum/inventory and guides; no large image archive in Git.
- P05.12: About/version metadata identifies app version/build, safe profile/capability info, no private endpoints or secrets; link acceptance evidence.

## Consequences and verification

See the milestone register and approved acceptance requirements. All M0–M6 work independent of corporate services, with synthetic/nonconfidential data, bounded live tests and actual home-service qualification. M7 handles actual enterprise integration and production gates. No implementation or tests authorized by this ADR alone; owner authorization and evidence required for each milestone.

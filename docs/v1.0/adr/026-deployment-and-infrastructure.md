# ADR-026 — Deployment architecture and infrastructure

- **Status:** Accepted (owner approved A10.1–A10.15)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3](../core-domain-model-and-consistency-requirements.md), [Phase 2](../deployment-workload-and-operational-requirements.md), [Phase 1](../requirements-and-architectural-principles.md)

## Context and alternatives

W01–W07 workload and RPO/RTO/availability objectives; no existing permitted independent backup infrastructure. Compare native services, Compose, Kubernetes, multi-host. External MinerU and AI compute do not run on a2md host.

## Decision

- A10.1–A10.3: Single-host Docker Engine/Compose on qualified supported Linux LTS, Ubuntu Server LTS preferred subject to IT. One immutable application image for separate API, durable worker, scheduled maintenance/one-shot migration roles; gateway and PostgreSQL images. No runtime public internet dependency; no local GPU mandate.
- A10.4–A10.5: Nginx initial same-origin HTTPS/static/API gateway or approved corporate equivalent; correct 200 MB transfer + multipart overhead, streaming/timeouts, restricted operational routes. Do not expose internal database/worker/API ports or artifact directories to employees. Independent dev/stage/prod DB, artifacts, secrets, config, logs and WS sandbox; testing can share hardware only with isolation, no prod/dev authoritative sharing.
- A10.6–A10.7: Offline qualified prebuilt immutable container image release bundle, pinned dependency inventory and checksums, versioned sanitized templates, migration notes, approved import/integrity checks; no credentials or confidential data in public build/repo. Persistent host-mounted paths logically separate database, artifacts, staging, bounded logs, releases, config and transient backup staging. No primary-host backup as independent recovery copy.
- A10.8–A10.9: Production CPU/RAM/storage/concurrency remain benchmark dependent. T14 testing reference (see W05), not production selection. Calculate daily import × actual average size × residence × measured amplification plus archive/Trash/temp/database/OS/headroom/backup. E.g. 500 × 50 MB × 30 = 750 GB of original bytes before early handover and overhead, illustrative not measured/conversions != imports. Admission reservations and 75/90 thresholds; separate lane budgets, bounded subprocess/transfer/memory/temporary storage; measure 5/10/20 active users.
- A10.10: 99.5% application availability objective, no HA mandate (3h36m per 30 days if continuous window; exact measurement protocol pending). Restart policies, readiness/liveness distinct from dependency health, graceful stop, host boot/recover durable acknowledged records, lease/reconciliation. No restart loop on independent dependency outage. Test T14 power/sleep/network stability.
- A10.11: Independent backup destination required before production, preferably dedicated server/NAS, not primary SSD. W07 4h disaster RPO/RTO, 14-day retention, coordinated manifest/DB consistency and automated integrity, measure completed recovery point recency not merely start frequency. Demonstrated restoration and reconciliation (deleted/delivered/uncertain operations) before resume; replacement host availability part of RTO.
- A10.12–A10.13: Versioned sanitized config templates, local protected actual config and credential resolution, no secret in image/repo/logs. Initial structured logs, restricted status and exportable metrics, backup health/storage/queue/dependency alerts via approved channels; Prometheus/Grafana/enterprise monitoring optional only if justified. Security specifics Phase 6.
- A10.14–A10.15: GitHub authoritative, Gitee one-way mirror, Pages pinned. Versioned qualified artifacts promoted through staging and owner authorization; verified recovery point and reviewed explicit migrations before upgrades, previous images and schema-aware rollback/recovery (not naive image downgrade). Vertical scale first then selectively move DB/worker/storage based on measured triggers; no K8s/HA/distributed services until new evidence. DT01–DT25.

## Consequences and verification

Single host no automatic failover; disaster RTO and availability are distinct. No production deployment until independent backups and recovery demonstrated, service and performance qualification passed, and detailed security/implementation scope approved. Runtime/image versions, final paths and precise hardware unselected.

Acceptance: DT01–DT25 in the [Phase 4 acceptance catalog](../system-architecture-and-technology-selection.md#4-architectural-acceptance-catalog). No tests are claimed to have passed here. Implementation requires detailed contract and approved milestone scope.

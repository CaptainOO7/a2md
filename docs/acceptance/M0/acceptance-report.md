# M0 engineering foundation acceptance report

**Owner acceptance — PENDING**
**Environment — E1, 2027-01-02, Asia/Shanghai (UTC+8)**
**Tested source — `5325374333bc49fc147fc9af759882fbee326b1b`**

The seven implementation commits on `feat/v1.0-m0-foundation` descend from approved main `d2414e8f41135ccf4743eeacea5644e7a052be54`. M0.8 adds only this report and reviewed captures. The following evidence qualifies the local engineering foundation for independent review. The documentation commit is identified by the PR head and is separate from the tested source.

Scope follows the [handoff](../../v1.0/m0-implementation-handoff.md), [register](../../v1.0/implementation-milestone-register.md) and [roadmap](../../v1.0/incremental-implementation-roadmap-and-acceptance-strategy.md), especially P03.1 and the M0 portions of P04.1–12. No external product services participated.

## Environment and reproducibility

MacBook Air M1, macOS 27.2 (26B123), native arm64 CPython 3.14.7, uv 0.12.5, independent PostgreSQL 17.12, Node 24.20.0, Chrome 159.0.8154.113 and Edge 159.0.4402.72. FastAPI 0.170.9, Uvicorn 0.58.0, Pydantic 2.14.4, pydantic-settings 2.16.4, SQLAlchemy 2.1.10, Psycopg 3.3.11, Alembic 1.20.1, pytest 9.2.0, Ruff 0.17.8 and HTTPX 0.29.0. The [lock](../../../backend/uv.lock) resolved 34 packages. All 32 installed packages were consistent.

Use the [backend runbook](../../../backend/README.md) from `backend/`. Its frozen installation command is for first setup. This run checked the existing isolated environment offline. The [sanitized template](../../../backend/.env.example) loaded with values identical to the default settings. Generate fresh local credentials through the bootstrap commands. Keep development and test profiles separate. Check ports before starting anything.

```sh
uv --no-config --no-cache --no-python-downloads lock --check --offline
uv --no-config --no-cache --no-python-downloads sync --frozen --offline --check
uv --no-config --no-cache pip check --offline
```

For a new private installation only, follow the runbook to install the independent binaries and run `.venv/bin/python -I scripts/local_pg.py init` once. Start only this cluster on free loopback port 55432.

```sh
.local/pg17/bin/pg_ctl -D "$PWD/.local/data" -l "$PWD/.local/postgres.log" -w -t 15 start
```

On a new cluster only, run `.venv/bin/python -I scripts/local_pg.py` with each of `prepare`, `identity`, then `worker` in order. Migrate under the separate migration login.

```sh
for profile in test development; do
  A2MD_PROFILE=$profile .venv/bin/alembic upgrade head
  A2MD_PROFILE=$profile .venv/bin/alembic current
  A2MD_PROFILE=$profile .venv/bin/alembic check
done
```

Follow the runbook for one-time synthetic invitation issuance and managed fixture setup. In separate terminals run the following processes. Open the loopback root on 18080 in a dedicated profile and enter the invitation only into the protected field.

```sh
A2MD_PROFILE=development .venv/bin/python -I -m a2md.api
A2MD_PROFILE=development .venv/bin/python -I -m a2md.worker
```

Stop both with Ctrl-C before the opt-in fault tests. The native recovery driver used the test profile, regression port 18081 and shortened lease settings. Only run against an idle dedicated cluster. The browser driver interrupts both dedicated databases briefly. Allow for retained synthetic test data on each run.

```sh
.venv/bin/python -I -m pytest -q
.venv/bin/python -I -m pytest -q integration --tb=no
.venv/bin/ruff check src tests integration migrations scripts
.venv/bin/ruff format --check src tests integration migrations scripts
.venv/bin/python -I -m a2md.export_openapi | cmp openapi.json -
.venv/bin/python -I integration/native_worker.py
.venv/bin/python -I integration/browser_workspace.py
.local/pg17/bin/pg_ctl -D "$PWD/.local/data" -m fast -w -t 15 stop
```

From the repository root run `node --test tests/*.test.cjs`. For prototype checks serve only `web/` on loopback 18082 as documented. In another terminal run `A2MD_ORIGIN=http://127.0.0.1:18082 node tests/browser.cjs interaction`. Substitute the suite names below. Select Edge with `A2MD_BROWSER=edge`, provide the disposable Chrome backup to compatibility and pass the numeric zoom factor to zoom. Stop the preview with Ctrl-C.

## Automated outcomes

| Suite | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Offline Python | 40 | 0 | 0 |
| PostgreSQL and filesystem | 75 | 0 | 0 |
| Existing deterministic JavaScript | 69 | 0 | 0 |
| V1 client and origin JavaScript | 7 | 0 | 0 |
| Total | **191** | **0** | **0** |

Inventory unchanged from M0.7. Python suites took 2.00 s and 8.78 s. Node reported 76 passes in 277 ms. Ruff lint passed and all 35 files were formatted. Frozen sync required no changes. Exported OpenAPI matched byte for byte. Native processes, manual probes and browser scenarios below are separate evidence and do not inflate the count. These timings measure test runs only.

## Traceability and observations

All rows below passed within M0 scope. Paths in the component and evidence columns are relative to [backend source](../../../backend/src/a2md/), [offline tests](../../../backend/tests/), [integration tests](../../../backend/integration/) or [browser tests](../../../tests/). Scenario IDs refer to the [architecture catalog](../../v1.0/system-architecture-and-technology-selection.md).

| Gate and criterion | Implementation | Evidence and observed outcome | Boundary |
|---|---|---|---|
| Q01 / P05.1–4 repository and release | Git history, Pages and mirror workflows | Local main, cached main and live GitHub and Gitee main matched the baseline. Reviewed the 53-file source diff, 11,039 additions and 8 removals. All 21 unrelated untracked evidence files matched the prior SHA-256 inventory. | No mirror write |
| Q01 / P04.2 historical UI | Original web assets and Pages tag ref | All eight local annotated tags matched inventory. GitHub prototype tag object `f2562aa68268c255e559c1ac0054791e92a07cad` peeled to `97f8692373cb1e001d10f4d57698067f5354fa81` on both remotes. Original web tree outside V1 and all GitHub configuration unchanged. | No deployment |
| Q02 / ADR-018 native startup | pyproject, uv.lock, config.py, api.py, worker.py | test_setup.py, startup sequence above and native runs below. Isolated package import, API root and assets 200, independent checksum worker completed jobs. | Existing binaries reused |
| Q02 / API01 | api.py, problems.py, openapi.json | test_api.py factory, lifespan, safe errors, concurrent IDs and contract tests passed. Liveness independent of DB. | No worker readiness claim |
| Q03 / ADR-019, P05.8 | local_pg.py, migrations 0001–0004 | Fresh bootstrap and empty test schema reached 0004, repeat upgrade succeeded. Alembic found no model changes there or in either existing profile. | No development reset |
| Q03 / ADR-038, ADR-039 | database.py, workspaces.py | test_database.py verified role restrictions, cross-database denial, commit, rollback, constraints, absent context, pool reuse and concurrent initialization. Original development row checks matched after restarts. | Application supplies trusted transaction context |
| Q04 / IT01–03, API02 | identity.py, invitations.py, private_api.py | test_identity.py lifecycle, switch, concurrent init and browser protection tests. Independent codes worked. Invalid, expired, revoked and disabled credentials, expired/replayed sessions, wrong Origin, missing or wrong CSRF and spoofing denied. | Development and test only |
| Q04 / owner isolation | Principal, workspace, artifact and operation repositories | test_two_owners_and_switch, test_two_owners, test_admission and role tests. A and B retained distinct workspaces, foreign artifact and operation reads matched missing 404s. | No enterprise claims |
| Q05 / ST04–08, API03 | storage.py, fixtures.py, artifact_api.py | test_artifacts.py kill, limits, competing publication, no-clobber, roots, damage, RLS and range cases passed. Native reads below verified persisted bytes. | Synthetic bytes only, no archive expansion |
| Q06 / JT01–04, JT07–08 | operations.py, operation_api.py, migration 0004 | test_operations.py verified atomic rollback, concurrent duplicate, key conflict 409, independent owner keys, scheduling, claim limits, restricted privileges and expired fencing. | One checksum lane |
| Q06 / JT10–11, JT14 | worker.py and guarded database functions | test_expiry, test_delay, native_worker.py and outage probe below. Bounded retries, terminal failure, unrelated progress and intact acknowledged work. | Local result fencing only |
| Q07 / FT01–03, API02 | frontend.py and web/v1 | test_frontend.py, workspace.test.cjs, authenticated.cjs and two-tab probe below. Trusted restore, empty workspace, responsive shell, disabled functions and no legacy import. | No document editing |
| Q08 / P04.1–3, P04.8 | pytest, Node and CDP harnesses | Suite table, browser results and captures below. No skipped automated cases. | macOS only |
| Q09 / P05.9 | Role grants, storage, session client and logging | Security review below. No actual local secrets, database files, managed payloads, browser profiles or raw logs in the diff. | Same OS account trusted |
| Q10–11 / P04.10–12 | This report and linked evidence | Handoff scope and minimum checklist mapped to the rows above. No blocking or exception-requiring M0 defect found. | Owner decision pending |

## Recovery evidence

**Database.** With the existing cluster stopped, a temporary owner-only directory used a copy of the bootstrap script, independent generated credentials and the same PostgreSQL binaries on 55432. The test database had no public tables before migration. It ended with owners, workspaces, invitations, app_sessions, artifacts, operations, work_items and the Alembic version table. The temporary cluster was stopped before the established cluster started. Verified the latter's system identifier, directory, port, database and role. Both profiles were already at 0004. Pre/post ordered row fingerprints matched for both development owners, workspaces, invitations, artifacts, operations and work items and all 16 original sessions. Three additional development sessions were opened and logged out by the read probes. Synthetic test records remain isolated.

**Publication.** Five real SIGKILL checkpoints in `test_kill` interrupted registration after intent, partial write, durable staging, publication and acceptance. Two reconciliation passes released the first two reservations and made or kept the last three available with stable IDs. Checked generated relative keys, restrictive descriptors, no symlink following, regular-file identity, SHA-256, exclusive Darwin rename and file/directory flushes. Missing, damaged, linked and FIFO substitutions failed closed. This does not establish behavior under uncontrolled hardware power loss.

**Retrieval.** Two previously registered development fixtures contained identical 65,536-byte sequences in distinct files. For both owners before and after API and database restart, metadata and full GET returned 200, HEAD returned 200 without a body, bounded, open and suffix reads returned 206 with matching bytes and bounds, and an out-of-range request returned 416 with a correlated problem. Foreign GET and HEAD returned 404 without length disclosure. During downtime retrieval returned 503. All 2 development and 136 available test files passed the final integrity check.

**Worker.** Admission returned 202 after commit. A discarded response replayed as 200 with the original ID. At the owner limit 16, new work returned 503 and replay still returned 200. A worker drained all 16 after logout. The database limits outstanding work to 16 per owner and 32 per lane, active claims to one per owner and two globally. Eligible owners are ordered by least recent service, then eligible time and ID. Three claims maximum. A three-second test lease survived a four-second computation with half-second renewals. Actual SIGKILL after claim and after computation each recovered at generation 2. Killing after commit retained generation 1. Superseded tickets could neither renew nor write success or failure. No duplicate authoritative result was observed.

**Outage and browser closure.** With one completed and one queued operation, stopping the dedicated database left live at 200 and made ready and new admission return 503. The shortened 250 ms poll produced five unavailable warnings over the first warning and following 1.1 seconds. On recovery ready returned 200, the completed result matched, queued replay returned 200, and the failed key was admitted as new work. Both finished. A separate Chrome probe admitted beta through the authenticated API, closed the browser, restarted the API and reauthenticated. The same ID remained queued until a native worker started and produced the expected SHA-256.

## Browser evidence

The [authenticated driver](../../../backend/integration/browser_workspace.py) ran through a temporary extension of the existing CDP harness. Chrome and Edge each used a shared profile for the transition and an independent disposable B profile. Both exercised initial 401, invalid invitation, valid login, first initialization 201, reload 200, distinct owners, logout 204, revocation 401, delayed response rejection, narrow layout and a legacy storage sentinel. The sentinel remained unchanged. Disabled actions started no workflow. UTC 15:01:32 displayed as 23:01:32 in Shanghai. Chrome additionally confirmed stable workspace ID after API restart, database outage with live 200 and ready and identity 503, unconfirmed logout 503, and recovery. Edge did not repeat the outage.

To repeat the extra two-tab check in a dedicated test profile, sign in as A and open the same origin in a second tab. In the peer, retain the A proof only in memory and pause delivery of a real workspace refresh after the response arrives. Sign out in the first tab. Verify the peer hides the workspace, clears the name and receives 401 on a protected read. Sign in as B, wait for both tabs to show B and release the held response. Compare the peer's workspace owner to the new server identity and submit an empty initialization with the old proof. Both browsers reconciled within the 15-second test bound, retained B and rejected the stale proof with 403. The app broadcasts session changes, rechecks on visibility and refreshes visible sessions every 30 seconds. The cross-tab, browser-close and additional outage probes were one-off qualification runs outside the counted suites.

### Sanitized captures

Actual 1440 × 900 browser output with synthetic display names. Invitation inputs were empty at capture time.

| Chrome | Edge |
|---|---|
| [Invitation](screenshots/chrome-01-invitation.png) · [Orchard](screenshots/chrome-02-owner-a.png) · [Collapsed empty workspace](screenshots/chrome-03-empty.png) | [River](screenshots/edge-06-owner-b.png) |
| [Unavailable](screenshots/chrome-04-unavailable.png) · [Signed out](screenshots/chrome-05-signed-out.png) · [River](screenshots/chrome-06-owner-b.png) · [Unconfirmed sign-out](screenshots/chrome-07-unconfirmed.png) | |

## Security and resources

- Invitation and session values use separate random selectors and 32-byte random secrets, domain-separated SHA-256 verifiers and constant-time comparisons. The server validates expiry, revocation and owner status. Session proof is bound by HMAC. Cookies are HttpOnly and Strict with Secure on HTTPS and a local HTTP exception. The client cancels old contexts and validates identity against both workspace responses. Login throttling is process-local.
- Bootstrap, migration, identity, runtime and worker authority are separate per profile except for the dedicated bootstrap administrator. RLS covers private workspace, artifact and operation access under runtime credentials. Credential and queue access is privilege-restricted. Worker functions have restricted grants, a fixed search path and database-time checks. Runtime logs use correlation IDs and status without request bodies. Local credential files were 0600 under private 0700 directories. The change set was checked against actual secret values and sensitive path patterns.
- Physical utilization was **critical at 92%**, with 16,120,000 KiB free at preflight and 16,123,956 KiB after database shutdown. Managed levels were normal. The 10 GiB physical reserve, 75% warning and 90% critical managed thresholds remain in force. Only bounded synthetic fixtures qualify for the local exception, at most 1 MiB each, 16 MiB per owner and 32 MiB per profile (64 MiB total). Ordinary unsafe admission remains closed. No storage cleanup or M1 ingestion approval.
- Temporary API and worker processes exited. The dedicated database reported shut down. The unrelated database and pre-existing port 8000 listeners were left alone.

## Prototype regression and disposition

All 18 local prototype invocations exited successfully. Chrome ran hosted, interaction twice, responsive, accessibility, consolidation, review, verification, delivery, library, settings, backup, zoom at 125%, 150% and 200%, and performance. Edge ran compatibility with the Chrome backup and hosted. Hosted used the local preview only. This is 16 Chrome and two Edge runs including repeats. Gallery generators were outside the functional suite. These prototype checks make no claim about real conversion or delivery.

**Engineering result — PASS for draft review.** No corrective source changes, blocking defects or requested waivers. Critical host utilization remains a non-blocking operational constraint for this bounded run and must be reassessed before ordinary ingestion. Other unqualified areas include whole-machine power failure, independent clean-machine installation, production load and restore targets, Windows, other browsers and screen readers. Enterprise identity, actual importing, providers, delivery, editing conflicts, lifecycle management and Docker belong to later scope.

**Q12 disposition.** Submit this evidence on the feature branch as a draft against GitHub main. Independent Architect review and explicit Project Owner acceptance remain outstanding. No merge, tag, deployment or next milestone is authorized by this report.

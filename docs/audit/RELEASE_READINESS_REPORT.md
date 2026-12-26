# RiskNexus release readiness

**Phase 08D verdict. Local Vite candidate GO. Hosted staging and production NO-GO pending approvals and hosted evidence.** Both client dependency scans reported zero findings after migration. Both blueprints specify ₹0 service classes, with authenticated public ML and Gemini disabled by default. See the [Phase 08D verification and rollback report](phase08d/VITE_MIGRATION_REPORT.md) and [₹0 runbook](phase08c/STAGING_RUNBOOK.md).

**Phase 08C verdict. Local release candidate GO. Hosted staging NO-GO pending authorization and hosted verification. Production NO-GO.** The shared ML pins and model-aware readiness were verified locally on Python 3.12.16 under Linux Gunicorn. The CRA CSS-minimizer fix reduces compile-time exposure. A controlled CRA migration is recommended before production. See the [Phase 08C release decision](PHASE_08C_RELEASE_READINESS.md) and [staging runbook](phase08c/STAGING_RUNBOOK.md).

**Phase 08B verdict. Local pinned rehearsal GO. Hosted staging NO-GO pending approval and hosted checks. Production NO-GO.** The default unpinned Linux ML build fails to load the saved model. A separate staging template and tested package pins address the local failure. The hosted environment and rollback artifacts remain unverified. See the [Phase 08B release gates](PHASE_08B_RELEASE_GATES.md), [CRA assessment](CRA_RELEASE_RISK.md) and [deployment checklist](DEPLOYMENT_CHECKLIST.md).

## Phase 08A record

**Local candidate GO. Production NO-GO.** Application SHA `6defc41` passed the applicable local checks. Production still needs identified rollback artifacts, staging evidence, an approved MongoDB index plan and a decision on the CRA tooling findings.

## Candidate and comparison

The candidate is on `improvement/phase-01-audit`. Local `main` and cached `origin/main` pointed at `950e9c3`. The merge base matched local `main`, with 19 candidate commits ahead. The cumulative diff covered auth and ownership, write consistency, frontend workflows, dashboard and register reads, both lockfiles, tests and the Render blueprint. No RiskNexus-local AGENTS.md was found. The tracked tree was clean at review start. Seven unrelated untracked files were preserved. Cached Git refs do not identify the currently deployed SHA. The historical cumulative whitespace check flagged one blank line at EOF in FINAL_ENGINEERING_REVIEW.md.

Phase 06B pagination was confirmed in the manager frontend, manager-only API and archived raw data. Filtering and sorting precede paging. The default is 25 rows and the maximum is 100. A fresh comparison with 6,000 synthetic risks and three employees reproduced 6,000 to 25 rendered rows, 1,583,888 to 6,711 uncompressed risk-response bytes and 216,083 to 988 DOM elements. Initial request count stayed at two. Median API workflow time was 130.9 to 16.1 ms across 15 samples after five warm-ups. Median time to rendered rows was 3,830 to 177 ms over three Chromium samples per build. Both variants used the same local API and database. The first-page explain still examined 6,000 documents. These single-client measurements do not establish production capacity. [Phase 06B methods and raw evidence](PERFORMANCE_REPORT.md#phase-06b-manager-register-pagination)

## Check results

| Check | Status | Evidence and limits |
|---|---|---|
| Node and lockfiles | PASS | 13 API subtests passed on Node 20.19.0 and 22.22.2 with isolated MongoDB. Installed versions present on this platform matched both lockfiles. Render runtimes remain unknown. |
| React, lint and build | PASS | Two React tests and zero-warning ESLint passed. The optimized CRA CI build compiled on Node 22.22.2 with a local API base. |
| API and browser workflows | PASS | 12 HTTP expectations and 70 Chromium route/viewport checks passed across 360, 390, 768, 1024 and 1440 px. No uncaught page errors or measured overflow. Firefox manager smoke passed. Tested employee registration, create/edit/delete and assignee visibility, manager assignment/status, paging and filter recovery, concurrent writes, role and ownership denials. |
| Startup, CORS and readiness | PASS locally | Production-mode local API initialization served readiness 200 and returned only the configured CORS origin for an unlisted Origin. The actual npm start command exited 1 for a short production signing secret, as expected. Readiness reflects Mongoose connection state. It cannot establish index presence or advisory health. |
| ML and provider fallback | PASS locally | Four Python tests passed. The saved model returned a prediction through Express and Flask. Missing and malformed advisory behavior and mocked Gemini were covered. |
| Linux Gunicorn | BLOCKED locally | Windows verified Flask. WSL lacked ensurepip for a disposable virtual environment, so the Linux install and Gunicorn launch remain staging gates. Python dependencies are unpinned. |
| Hosted environment | NOT TESTED | The blueprint declares a static SPA rewrite, backend readiness and Gunicorn ML service. Live Render services, proxy trust, index rollout, backups and live Gemini were outside local verification. |

## Dependency assessment

The client full and omit-dev audits each reported 35 entries, including 16 high, 10 moderate and 9 low. The server reported zero in both scopes. A non-forced, lockfile-only remediation trial in scratch preserved both lockfiles byte-for-byte and changed no counts. npm proposed a breaking react-scripts replacement for several findings. No compatible change was justified by the trial.

CRA is declared as a regular dependency, so omit-dev still includes build, development server and test chains. Webpack development server and middleware findings matter when that server is exposed. SVG/CSS/HTML processing and Workbox/serializer paths remain relevant to build input and CI exposure. The app uses no service-worker registration. New build source maps contained React, React DOM, React Router, Scheduler and Babel helpers among mapped third-party sources. None of the flagged package names appeared there. The scan and maps do not establish absence of vulnerable behavior.

No high-severity path in the served static application was demonstrated locally. Production remains blocked until a security owner reviews build input and secret isolation, confirms CRA's development server is private and documents acceptance or remediation of residual findings. A reachable high-severity issue in the deployed environment blocks release. [Previous security triage](SECURITY_REVIEW.md) · [npm audit semantics](https://docs.npmjs.com/cli/v10/commands/npm-audit/)

## Production gates

Identify deployed commits and rollback artifacts per service. Verify both Node build runtimes, the Linux model process, staging connectivity and CORS, database indexes and backup/restore. Verify live Gemini only with approved provider access and data. Obtain developer and release-owner approval before remote actions and database-owner approval for production data or indexes. [Release and rollback checklist](DEPLOYMENT_CHECKLIST.md)

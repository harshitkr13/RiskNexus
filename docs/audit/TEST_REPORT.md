# Test report

Baseline `950e9c3`. Windows, Node 22.22.2, npm 10.9.7 and Python 3.12.4. Existing Node and Python dependencies were used. The test environment used MongoDB 7.0.24 with a temporary database and local Flask. The build was served with SPA fallback. No production accounts or data were used.

| Check | Result | Evidence |
|---|---|---|
| Frontend production build | Passed | `npm --prefix client run build` in PowerShell with CI set via environment. 69.98 kB gzip JS and 4.30 kB gzip CSS. |
| Frontend ESLint | Passed | From `client/`, `node node_modules/eslint/bin/eslint.js --no-eslintrc --config node_modules/eslint-config-react-app/index.js src --ext .js`. |
| Frontend Jest baseline | No tests found | From `client/`, CRA test with `--watchAll=false --runInBand` exited 1. |
| Backend/ML static checks | Passed | Tracked server JS parsed with `node --check`. ML Python modules parsed with `ast.parse`. Server has no lint or test script. |
| Local HTTP baseline | 11/12 matched | Anonymous and role guards, employee edit, manager assignment/status, assignee visibility, delete, ML and disabled AI passed. Invalid category returned 500. |
| Registration, login and create in Chromium | Passed | Used actual forms and a local account. First Tab after loading sign-in focused email. |
| Responsive route matrix | 42 visits | 14 cases at 390, 768 and 1440 px. Covered all defined pages, anonymous manager redirect, assignee detail and unknown path. No uncaught page errors or document-wide overflow. Unknown path blank at all sizes. Manager table content is clipped at the right edge of its inner scroll region at 390 px. |
| Dependency advisories | Findings | `npm audit --json` reported 58 client entries and 9 server entries. Server `npm audit --omit=dev --json` reported 6 entries including 3 critical. Client count includes build tooling. |
| Git whitespace | Passed | `git diff --check` produced no output. |
| Live Gemini, Render, high-load DB, additional browsers and full accessibility audit | Not tested | Local AI credential was deliberately empty. Provider success and production operation remain separate checks. |

Prior runs encountered ML startup timing and a browser executable version mismatch. The completed run waited for Flask readiness and used the installed Chromium binary. Local test services were shut down after capture.

[Machine-readable API/browser outcomes](baseline/results.json) · [Home desktop](baseline/home-1440.png) · [Manager dashboard mobile](baseline/manager-dashboard-390.png) · [Employee risk list mobile](baseline/employee-list-390.png) · [Unknown page](baseline/unknown-390.png).

The pre-existing screenshots in the adjacent RiskNexus-Audit-Phase01 folder are historical. These linked captures came from the fresh isolated run.

## Phase 02 local verification

Run `npm test` in server/. Supply a local mongod executable on PATH or set MONGOD_BINARY to its full path. The suite creates an isolated temporary database, uses an ephemeral signing key, and stops its database at teardown. Run `python -m unittest -v test_predict` from ml/ with the project requirements installed.

- Seven Node integration subtests passed. They cover startup/config, liveness/readiness across disconnect, safe parser errors, duplicate registration races, real role authorization, score boundaries, invalid risk inputs, stale saves, assignment retries, provider response handling, token expiry and shared quotas.
- Three Python tests passed using the checked-in model and a forced inference error.
- The server lockfile installed cleanly with npm ci. npm audit --omit=dev returned zero. The full server tree retains two moderate development entries.
- Client ESLint and optimized build passed. The JS and CSS bundles measured 70.58 kB and 4.30 kB gzip. A local WebSocket client/server round trip passed with the upgraded development transport. npm audit reported 40 client entries (9 low, 12 moderate, 19 high, zero critical).
- Browser registration, sign-in and risk creation passed with synthetic data. Across 42 route visits the browser recorded no uncaught errors. Anonymous manager access redirected to login. The unknown route still rendered blank (RN-05). The local API matched all 12 expected HTTP statuses, including scoring-related input rejection, real ML success and graceful unavailable AI. Live Gemini and Render were outside the verification environment.

## Phase 03 local verification

| Check | Result | Evidence |
|---|---|---|
| Backend integration | 9/9 subtests passed on both Node 22.22.2 and Node 20.19.0 | Temporary MongoDB 7.0.24. Covered concurrent create retries, mismatched submission keys, stale versions, zero-valued edits, lifecycle counts, ownership, invalid operations and Phase 02 security regressions. |
| Python | 4/4 passed | Tested the existing model, invalid feature values and JSON, and forced inference failure. |
| Provider contracts | Passed locally | Real Flask prediction in the local stack. Mock responses exercised feature mapping, malformed and unavailable ML responses, and Gemini success, failure and timeout configuration. |
| Client install, lint and optimized build | Passed | Clean npm ci, standalone ESLint and CI production build. Gzip output was 72.01 kB JS and 4.30 kB CSS. |
| Dependency review | Server production 0, client 38 advisories | Non-forced lockfile updates took Express to 4.22.3 and qs to 6.16.3 in the client tooling tree. Remaining client audit counts are 9 low, 10 moderate and 19 high. Treat the npm counts as dependency-tree findings. |
| Chromium and local HTTP | 42 route visits and 12/12 HTTP status checks passed | 390, 768 and 1440 px. No uncaught page errors or document-wide overflow. Tested registration, sign-in, creation confirmation, zero-value edit, queue sorting and filtering, reassignment, resolution, read-only assignee access, and fallback recovery. A deliberately disabled Gemini returned the expected 503 and showed Retry. No unexpected console or network errors were recorded in the focused edit, manager, assignee and fallback journeys. A separate 390 px rerun delayed one status response and confirmed that both overlapping manager row updates stayed visible. |
| Runtime and configuration | Local review passed | Backend manifest and three locked database packages declare 20.19.0 minimum. Render blueprint contains frontend SPA rewrite, backend readiness endpoint and matching configured service origins. |

Before Phase 03, the same owner edit with an unchanged zero showed a required-fields error and an unknown route rendered an empty body. Both now work in the production build.

The local exercises used synthetic accounts, an ephemeral signing secret and a disposable database. Render deployment, live Gemini, multi-browser coverage and concurrent-load performance remain unverified.

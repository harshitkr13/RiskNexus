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

## Phase 04 local verification

| Check | Result | Scope |
|---|---|---|
| Backend regression | 9/9 integration subtests passed | Node 22.22.2 and isolated MongoDB. Included roles, quotas, input validation, scoring, replay protection, version conflicts, lifecycle counts and provider boundaries. |
| Python | 4/4 passed | Existing model, invalid features and forced inference failure. |
| Client lint and production build | Passed | ESLint with zero warnings and CI production build. 73.04 kB JS and 4.28 kB CSS gzip. |
| Local HTTP | 12/12 matched | Authentication and authorization failures, creation, assignment, status, actual Flask prediction and expected disabled Gemini 503. |
| Chromium layout | 70 visits passed | Fourteen routes or role-specific views at each of 360, 390, 768, 1024 and 1440 px. Zero uncaught page errors, document overflow, table overflow or measured out-of-viewport controls. |
| Browser journeys | Passed | Registration feedback, sign-in, submission confirmation, zero-impact edit, stale draft recovery, assignee permissions, search and score sort, overlapping manager writes, resolution, local ML, disabled Gemini retry and unknown-route recovery. Focused paths recorded no unexpected console or network errors. |
| Keyboard | Passed | Initial sign-in focus, tab to the visible skip link, Enter to the workspace main region, and keyboard activation of a risk link with route focus and active navigation. |
| Palette spot checks | Passed for reviewed pairs | Text pairs ranged from 6.01:1 to 13.52:1 on their primary surfaces. The standard focus ring measured 4.69:1 on the workspace background. Input borders measured 3.62:1 on white. |

[Before-and-after screenshots](phase04/VISUAL_EVIDENCE.md)

Outstanding checks include a screen-reader and cross-browser audit, live Gemini, and Render staging. Client dependency advisories from Phase 03 remain open. The data model still has no persisted risk event history or mitigation plan.

The loopback preview was left running at http://localhost:3000. Chromium verified sign-in and workspace access for both synthetic demo roles, including a populated priority queue and risk register.

## Phase 05 local verification

| Check | Result | Evidence |
|---|---|---|
| Node and MongoDB regressions | 10 integration subtests passed on Node 20.19.0 and 22.22.2 | Existing authorization, scoring, throttling, idempotency and optimistic concurrency plus bounded dashboard parity, compact register visibility and outbound ML cancellation. |
| Python | 4/4 passed | Existing Flask model, validation and failure handling. |
| HTTP | 12/12 statuses matched | Isolated API and real local Flask alongside simulated Gemini success, unavailable and timeout behavior. |
| Chromium | 70 route visits passed | 360, 390, 768, 1024 and 1440 px. No uncaught page errors or measured overflow. Rechecked registration, reports, zero-value edits, stale drafts, more than one manager row update, owner and assignee paths, active navigation and keyboard focus. |
| Advisory lifecycle | Passed | One provider request for two immediate Gemini clicks, no scheduled ML retry after navigation, and server-side outbound transport cancellation on requester disconnect. |
| ESLint and build | Passed | Zero-warning lint and CI production build. A rebuild with the Underscore override produced byte-identical deployed JS and CSS to the Chromium-tested build. |
| Dependency scan | 35 client findings, 0 server production findings | Client before 38. Server full tree has two moderate development entries. See the performance report for package scope. |

[Phase 05 performance report](PERFORMANCE_REPORT.md)

## Phase 06

VERIFIED locally: 12 backend subtests on each of two Node versions, four Flask tests, two React component tests, zero-warning ESLint, CI production build, 12 HTTP expectations and 70 Chromium visits. Firefox smoke coverage passed at 390 px. The [engineering review](FINAL_ENGINEERING_REVIEW.md) records limits and benchmark variability. [Browser results](phase06/browser.json) · [Benchmark output](phase06/benchmark.json).

## Phase 06B

Backend verification passed 13 integration subtests on each of Node 20.19.0 and 22.22.2. The two React tests, four Flask tests, zero-warning ESLint and optimized CI build passed. See the [browser and benchmark evidence](PERFORMANCE_REPORT.md#phase-06b-manager-register-pagination).

Chromium passed all 70 route/viewport checks across 360, 390, 768, 1024 and 1440 px, 12 HTTP expectations and the existing interaction checks, with zero uncaught page errors and no measured overflow. The large-data check verified 25 rows at 390, 768 and 1440 px. At 390 px, Enter advanced pages without moving focus. Resolving the only record on page two returned to page one and retained both title and status filters. Firefox at 390 px passed sign-in, manager dashboard and register smoke checks. The dashboard issued one API request per measured navigation. [Browser results](phase06b/browser.json)

## Phase 07 verification

Re-ran the 13 backend subtests on Node 20.19.0 and 22.22.2, two React component tests, four Python tests, ESLint and the CI production build. Verified compiled public and authenticated workspace pages against disposable local services. [Readiness evidence](FINAL_READINESS_REPORT.md#verified-local-release-checks)

## Phase 08D Vite and zero-cost hosting

The 13 backend subtests, the two migrated React tests, six Flask tests, and ESLint passed. A clean Linux Node 22.24.0 install and Vite build passed. Browser verification covered 42 Chromium route and viewport checks, Firefox smoke, real Vite preview refresh and the manager register seeded with 6,000 synthetic risks. The paired CRA/Vite screenshots were visually inspected and matched pixel-for-pixel. Public ML prediction returned 401 without a token, and the real authenticated Express-to-Gunicorn call succeeded. Gemini was disabled locally with quota handling covered by mocks. [Full results and screenshots](phase08d/VITE_MIGRATION_REPORT.md#functional-and-visual-verification)

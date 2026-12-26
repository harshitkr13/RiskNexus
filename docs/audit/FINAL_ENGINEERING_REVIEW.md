# Phase 06 engineering review

**Verdict.** Ready for local development, a portfolio demonstration and Phase 07 planning. Production sign-off remains open. The review found four reproducible application defects and no unresolved critical defect in the tested paths.

## Scope and method

The original application baseline is 950e9c3. The review began at 233a09c on improvement/phase-01-audit. It traced changes from that baseline through the API, schemas, client routes and provider boundaries. Verification used generated accounts and disposable loopback MongoDB, a local Flask model and the optimized frontend. The browser harness directed the compiled API URL to the isolated API port. Earlier reports supplied hypotheses and comparison data.

## Defects and regression evidence

| ID | Severity | Before the fix | Verified outcome |
|---|---|---|---|
| RN-21 | P2 | A manager assigning the same employee with uppercase hex in the ID reset an in-progress risk to Under Review. String equality treated equivalent ObjectIds as different. | ObjectId equality preserves the current status. A genuinely different assignee still moves the risk to review. |
| RN-22 | P2 | A legacy risk without status appeared as Open in the register. The aggregation counted it in total but omitted it from open and unresolved counts. | A raw legacy fixture now agrees across the register, summary and dashboard. |
| RN-23 | P2 | A temporary 503 from the account lookup erased a valid session. Every unsuccessful response took the sign-out path. | The component test retains the token, renders the error and stays on the dashboard. A 401 still requires sign-in. |
| RN-24 | P2 | After a promotion, the account lookup sent the employee to the manager dashboard, whose route guard still saw the old employee role. | A role mismatch sends the user to sign in for a fresh token. The regression test checks both navigation and credential removal. |

The backend fixes are in c06da81, the account fixes in af19510 and the development dependency remediation in 9fa2205. Each application regression failed on the prior implementation.

## Verification matrix

| Requirement | Status | Evidence and boundary |
|---|---|---|
| API workflows and invariants | VERIFIED | Real HTTP and MongoDB tests cover creation, zero impact, severity boundaries, ownership, assignment, allowed statuses including reopening, idempotency and stale editor versions. Manager dashboard order, row caps, category counts, resolved exclusion and projected fields have explicit assertions. |
| Concurrent operations | VERIFIED | Two status requests were held at the save boundary after loading the same version. The real database accepted one, returned a conflict for the other and held the winning status. Separate browser coverage overlapped updates on different rows. Sequential manager writes still apply to current state. |
| Test quality and isolation | VERIFIED | The suite uses a fresh database per run, a shared fixture across ordered subtests and cleanup. A model-only conflict assertion previously left controller handling untested. The new test exercises the HTTP endpoint. Browser checks include route and heading assertions alongside geometry. |
| Local runtimes, lint and build | VERIFIED | Original ten Node subtests passed independently on both supported Node versions. Final twelve passed on 20.19.0 and 22.22.2. The parent suite is excluded from these counts. Four Python tests and two React component tests passed. ESLint passed with zero warnings. CI production compilation passed. |
| UI and critical journeys | VERIFIED | Twelve HTTP expectations and 70 Chromium visits across 14 cases at 360, 390, 768, 1024 and 1440 px. Zero uncaught page errors or measured overflow. Covered login, registration, employee and manager dashboards, creation, edit, detail, registers, sort/filter, assignment/status, stale draft, advisory errors and unknown-route recovery. Keyboard checks included skip navigation, focus and detail links. [Recorded checks](phase06/browser.json) |
| Accessibility and browser breadth | PARTIALLY VERIFIED | Firefox at 390 px passed manager sign-in, dashboard and register. First keyboard focus landed on an input with a solid outline. Chromium exercised labels, keyboard navigation and success, empty and error feedback. Transient loading presentation was inspected in source. Screen-reader journeys and WebKit were NOT TESTED. |
| ML and AI integration | PARTIALLY VERIFIED | The actual saved Flask model returned a local prediction. Invalid feature shapes, missing service, unexpected outputs and user-facing fallback were tested. Gemini SDK mocks verified the timeout setting, response filtering and provider failure. Duplicate clicks and cancelled retry were exercised in Chromium. Actual Gemini deadlines, accuracy on new field data and vendor cancellation were NOT TESTED. |
| Deployment | PARTIALLY VERIFIED | Render blueprint, SPA fallback, origins, API URL, readiness and startup were inspected. Local database readiness passed before/after disconnect. Production index installation, permissions, ingress client identity, live service URLs, cold starts and staging rollout were NOT TESTED. |
| Security and dependencies | PARTIALLY VERIFIED | Backend identity, privilege and ownership checks passed locally. CRA advisories and deployment-specific controls remain open. [Security review](SECURITY_REVIEW.md) |

## Performance and capacity

The benchmark warms each workflow five times, then measures 30 sequential samples against 6,000 synthetic risks and 100 users. Multiple requests within one workflow run concurrently. Times include local HTTP, response reading and JSON parsing. The fixture uses warm indexes and one client.

| Workflow | Phase 04 archived median | Phase 05 archived median | Phase 06 medians, two runs | Response bytes / requests |
|---|---:|---:|---:|---:|
| Manager dashboard | 415.5 ms | 44.1 ms | 42.1 / 71.9 ms | 2,273 / 1 |
| Employee register | 23.8 ms | 12.7 ms | 11.1 / 24.0 ms | 35,010 / 1 |
| Manager register plus employees | 396.4 ms | 189.6 ms | 184.6 / 399.2 ms | 1,685,119 / 2 |

**VERIFIED** for payload, request count and employee index use. Exactly 122 documents were examined for 122 returned, compared with 6,000 examined in the archived baseline. Dashboard totals still require an organization-wide aggregate. **PARTIALLY VERIFIED** for latency. The second run overlapped local preview startup. The manager register median varied by more than a factor of two. Treat the historical speedups as workload-specific. [Latest benchmark](phase06/benchmark.json) · [Earlier measurements](PERFORMANCE_REPORT.md)

**Large-register readiness is limited.** A Chromium test injected 6,000 projected risks into the real manager register with a small employee list. It rendered 216,084 DOM elements and took 5.2 to 9.2 seconds from navigation to the last row across three samples. JS heap snapshots ranged from roughly 76 to 180 MB and exclude native memory. Search still narrowed the result to one row. This synthetic rendering measurement excludes the cost of fetching the full register and understates option counts for a large employee directory. Before a rollout at this scale, implement and test bounded register rendering. Server-side pagination should preserve authorization, global search, filters, stable ordering and edit feedback across pages. That contract change is separate from this review.


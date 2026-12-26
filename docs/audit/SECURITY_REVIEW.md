# Phase 06 security review

See the [Phase 08C CRA decision](PHASE_08C_RELEASE_READINESS.md#cra-decision) for current remediation and the [Phase 08B path inventory](CRA_RELEASE_RISK.md) for the original dependency evidence.

| Control | Status | Local evidence and remaining risk |
|---|---|---|
| Authentication and authorization | VERIFIED | The server signs seven-day JWTs, verifies HS256 and expiration, then reloads the account role. Tests exercise expired sessions, demotion and deleted accounts. Public registration forces employee membership. Manager summary, dashboard, employee directory and advisory routes require server-side authorization. |
| Ownership and response fields | VERIFIED | Owner edits and deletes, assignee reads and unrelated-user denial were exercised with synthetic accounts. Compact registers project fields and omit user emails and descriptions. The login response excludes password hashes. Idempotency metadata is withheld from submissions. |
| Input, errors and quotas | VERIFIED | Invalid JSON returns a generic 400. Numeric bounds, category validation and stale writes are covered. Duplicate registration yields the same reply and a single row. Missing-user and incorrect-password bodies match. Shared Mongo counters returned 429 with a retry hint and recovered in the next window. Timing differences and distributed ingress were not measured. |
| CORS, headers and environment | PARTIALLY VERIFIED | Local responses to an unlisted Origin emitted only the configured allowed origin and a nosniff header. Missing configuration and short production signing secrets failed startup checks. Staging must verify actual HTTPS, origin and trusted proxy settings. CORS is browser policy. The API separately authenticates each protected call. |
| Session and provider exposure | PARTIALLY VERIFIED | Browser tokens live in local storage, making script integrity important. The server retains the Gemini key. Risk title and description can be sent to the provider on manager request. Authorization for real organizational data, retention and provider handling require deployment review. |
| Operational controls | NOT TESTED | Secret rotation, backups and restore, Atlas network rules, production index privileges and vendor billing/cancellation were outside the local environment. |

## Dependency exposure

The client lockfile produced 35 npm audit entries with both a full scan and omit-dev. The distribution was 16 high, ten moderate, nine low and zero critical. The only flagged direct dependency is react-scripts. The other 34 entries are transitive. CRA is declared in dependencies, so omitting development dependencies does not exclude its build, test and development server chains.

- SVG/selector, PostCSS/CSS and serializer/Workbox chains can process inputs during compilation. Review untrusted contributions and build inputs as part of the build environment threat model.
- Webpack dev server, middleware and SockJS have exposure when the development server runs. The Render frontend blueprint serves compiled static files. Jest, jsdom and proxy-agent chains are associated with tooling and tests.
- Inspection of emitted JS source maps found React, React DOM, React Router, Scheduler and Babel helpers among mapped third-party sources. None of the flagged package names appeared as a mapped runtime package. Source maps alone cannot prove absence of every reachable vulnerable behavior.
- In an isolated copy of each lockfile, a non-forced npm audit fix changed no package versions or counts. For several CRA chains npm offered react-scripts 0.0.0 as a breaking change. A separately approved toolchain migration requires build, browser and test parity. Audit entries include affected dependency parents and cannot be read as 35 independently reachable application vulnerabilities. [npm audit semantics](https://docs.npmjs.com/cli/v10/commands/npm-audit/)
- The server production dependency scan was clean. Its full scan initially listed two moderate entries, direct development watcher nodemon and transitive minimatch. Pinning nodemon from 3.1.14 to 3.1.11 changed that development tree. Both scans then reported zero. The watcher CLI version and the API suite on both Node versions passed. Revisit the pin when an updated watcher resolves the affected chain.

**Release assessment.** No critical application issue was confirmed within these local checks. CRA toolchain exposure, real ingress, public ML service access and deployment controls still need an explicit production decision. The audit covers npm advisories and selected application paths. It does not certify the full software supply chain.

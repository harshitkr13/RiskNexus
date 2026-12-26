# Project state

- Repository is RiskNexus. Branch is `improvement/phase-01-audit`, based on `950e9c3`. Existing untracked report, interview guide and PDF generation files were preserved.
- React 18 with Vite and React Router, Express 4 with Mongoose and MongoDB, Flask with a serialized scikit-learn model, optional Gemini advisory. Render blueprints declare the Free SPA, API and ML services.
- Public registration creates employee accounts. Sign-in returns a seven-day JWT. Client routes check stored tokens for navigation. Express checks authorization and limits assignment/status changes to managers. Employees see own and assigned risk records. Scores are computed server-side from likelihood and impact; the ML result and AI advisory are separate.
- Models are User and Risk. User email has a unique index; Risk references creator and optional assignee. Risk status and severity are enumerated. Repository includes a trusted model artifact and training dataset.
- The frontend uses public `VITE_API_URL`. The API and Flask share a separate `ML_SHARED_TOKEN`. Atlas and JWT secrets stay on the API. Gemini defaults to disabled. See the [environment table](phase08c/STAGING_RUNBOOK.md#environment-values).
- Start with [audit findings](AUDIT_REPORT.md), [tests](TEST_REPORT.md) and [Phase 02 plan](EXECUTION_PLAN.md). The browser and API observations are in [baseline/results.json](baseline/results.json).

## Phase 02 backend milestone

Branch `improvement/phase-01-audit`. Node 20.19+ is required by the updated Mongoose/driver stack. Node 22.22.2 was used locally. Startup requires MONGO_URI and JWT_SECRET. Production requires a signing secret at least 32 bytes long. GET /api/health stays live independently of database state. GET /api/health/ready returns 200 while connected and 503 while disconnected.

Login permits 40 requests and registration permits 20 requests per client IP per 15-minute fixed window. The store is MongoDB with a TTL index. Missing or unavailable state fails closed. The default uses the network peer address. Set TRUSTED_PROXY_CIDRS only to trusted ingress addresses or CIDRs where forwarding headers are overwritten. Confirm the observed client address on staging before rollout. Multiple users sharing one address share a quota. Duplicate registration returns the same 201 response as initial registration; only one record is created. Existing JWTs retain their expiry, while current membership and role are checked on every protected request.

Risk edits use optimistic concurrency. Clients receiving 409 should reload before retrying. Managers can assign only employees. Assigning the same employee again preserves workflow progress. All four documented statuses remain selectable by a manager. The Gemini call sends the risk title, description and scoring fields to the configured provider on explicit manager request. Configuration and credentials on deployed instances have not been changed.

## Phase 03 workflows

Creation confirms on the new risk detail page. For clients that send Idempotency-Key, the API scopes retries to the reporter and stores the key with the risk. An identical retry returns the existing risk with HTTP 200. A different payload using the same key returns 409. Creation still returns 201. The browser keeps the key for retries of the same form submission while the form is open. Deleting the risk also removes its submission key.

The reporter can edit a risk with zero financial or regulatory impact. The edit form sends the version it loaded. On conflict it asks the reporter to review the current record. Older API clients may omit the version. The detail page shows status, assignee and last update. There is no event log or persisted mitigation plan in the current schema.

Managers can sort the filtered register by score. The dashboard's priority queue covers unresolved high and critical risks. Overall summary totals include resolved risks. The available status values are Open, Under Review, In Progress and Resolved. Managers may move between any of them. Assigning a different employee sets Under Review. Repeating the same assignment preserves the current status.

Flask validates the model's eight input features. Express checks the prediction fields before returning them. Both model estimates and Gemini suggestions are advisory and transient.

The backend manifest and the locked Mongoose, MongoDB driver and BSON versions require Node 20.19.0 or newer. The existing Render blueprint declares SPA fallback, backend readiness and cross-service URLs. Staging still needs runtime, ingress, database index, model startup and live provider checks.

## Phase 04 interface

RiskNexus uses a shared role-aware workspace navigation with a skip link and focus on the main region after client-side navigation. Role links are for orientation. API authorization and data rules are unchanged.

The interface uses a forest-green accent, neutral surfaces, a system typeface, visible focus, and text labels for every severity and status. The landing page uses the actual likelihood × impact matrix as its visual anchor. Within the workspace, the dashboard leads with unresolved work, the register adapts comparison rows to labeled records on narrow screens, and risk forms use three field groups.

The existing browser fixtures cover report creation, zero-value edits, overlapping manager updates, the transition to resolved, the assignee view, local ML and Gemini failure. Risk event history and mitigation plans remain unsupported by the schema.

See [Phase 04 visual evidence](phase04/VISUAL_EVIDENCE.md) for the before-and-after pairs and [the test report](TEST_REPORT.md) for the verification scope.

## Phase 05 read paths

The manager overview uses `GET /api/risks/dashboard` for status and severity totals, category counts, and up to five recent and five unresolved high-priority risks. The register uses `GET /api/risks?view=register` for projected records and the authenticated viewer ID. The original list and summary response contracts remain available.

Employee reads use compound reporter/date and assignee/date indexes. Both indexes require space and maintenance on writes. The current register still loads all visible projected records for local search, sorting and filtering. The dashboard still scans the risk collection for organization-wide totals.

Manager routes load their page code and styles on demand. Advisory buttons guard against duplicate submissions within a mounted detail page. Leaving the page cancels pending client work and propagates cancellation to the outbound transport. A vendor may continue processing a request it already accepted.

See [Phase 05 performance evidence](PERFORMANCE_REPORT.md) for measurements and tradeoffs.

## Phase 06

Phase 06 completed on the local improvement branch. Core workflows passed independent verification on Node 20.19.0 and 22.22.2. Local development and portfolio demonstrations can proceed. Production approval still requires the dependency, capacity and staging decisions in the [engineering review](FINAL_ENGINEERING_REVIEW.md).

## Phase 06B

The manager register now uses the manager-only GET /api/risks/register endpoint. The UI loads up to 25 rows at a time, with global title search, category/status/severity filters, stable sorting and exact filtered counts. The existing employee and dashboard contracts are unchanged. See the [scalability evidence](PERFORMANCE_REPORT.md#phase-06b-manager-register-pagination).

## Phase 07 handover

The final delivery package includes the README, architecture walkthrough, technical interview guide, current synthetic-data screenshots and a scored readiness assessment. The production build and all local suites passed on the Phase 06B application source. See the [readiness report](FINAL_READINESS_REPORT.md) for release gates and the verified preview.

## Phase 08B release gates

The isolated local rehearsal used a pinned Linux ML environment and synthetic MongoDB data. The default unpinned Python install failed model loading on Linux. The separate staging blueprint is a local draft. Hosted staging and production remain NO-GO. See the [release gates and outstanding approvals](PHASE_08B_RELEASE_GATES.md).

## Phase 08C local release candidate

Both Render blueprints now pin the tested runtimes and use the same Python requirements, Gunicorn start command and ML readiness endpoint. The scoped CRA CSS-minimizer serializer patch addresses that build path. Hosted staging and production remain NO-GO. See the [current release decision](PHASE_08C_RELEASE_READINESS.md) and [staging runbook](phase08c/STAGING_RUNBOOK.md).

## Phase 08D Vite and zero-cost hosting

Vite and Vitest replaced CRA's build and test tooling. The Render static output and SPA rewrite retain their existing paths. Public Flask predictions now require the server-to-server bearer token and hosted requests use HTTPS. Both blueprints use Render Free services, with Atlas Free supplied separately. Hosted stages remain pending. [Migration report](phase08d/VITE_MIGRATION_REPORT.md) · [₹0 runbook](phase08c/STAGING_RUNBOOK.md)

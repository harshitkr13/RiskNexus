# Project state

- Repository is RiskNexus. Branch is `improvement/phase-01-audit`, based on `950e9c3`. Existing untracked report, interview guide and PDF generation files were preserved.
- React 18 with CRA and React Router, Express 4 with Mongoose and MongoDB, Flask with a serialized scikit-learn model, optional Gemini advisory. Render blueprint declares the three services.
- Public registration creates employee accounts. Sign-in returns a seven-day JWT. Client routes check stored tokens for navigation. Express checks authorization and limits assignment/status changes to managers. Employees see own and assigned risk records. Scores are computed server-side from likelihood and impact; the ML result and AI advisory are separate.
- Models are User and Risk. User email has a unique index; Risk references creator and optional assignee. Risk status and severity are enumerated. Repository includes a trusted model artifact and training dataset.
- Configuration keys are `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `ML_SERVICE_URL`, `GEMINI_API_KEY`, `PORT` and `REACT_APP_API_URL`. Local tests injected temporary DB and JWT settings, and disabled Gemini.
- Start with [audit findings](AUDIT_REPORT.md), [tests](TEST_REPORT.md) and [Phase 02 plan](EXECUTION_PLAN.md). The browser and API observations are in [baseline/results.json](baseline/results.json).

## Phase 02 backend milestone

Branch `improvement/phase-01-audit`. Node 20.19+ is required by the updated Mongoose/driver stack. Node 22.22.2 was used locally. Startup requires MONGO_URI and JWT_SECRET. Production requires a signing secret at least 32 bytes long. GET /api/health stays live independently of database state. GET /api/health/ready returns 200 while connected and 503 while disconnected.

Login permits 40 requests and registration permits 20 requests per client IP per 15-minute fixed window. The store is MongoDB with a TTL index. Missing or unavailable state fails closed. The default uses the network peer address. Set TRUSTED_PROXY_CIDRS only to trusted ingress addresses or CIDRs where forwarding headers are overwritten. Confirm the observed client address on staging before rollout. Multiple users sharing one address share a quota. Duplicate registration returns the same 201 response as initial registration; only one record is created. Existing JWTs retain their expiry, while current membership and role are checked on every protected request.

Risk edits use optimistic concurrency. Clients receiving 409 should reload before retrying. Managers can assign only employees. Assigning the same employee again preserves workflow progress. All four documented statuses remain selectable by a manager. The Gemini call sends the risk title, description and scoring fields to the configured provider on explicit manager request. Configuration and credentials on deployed instances have not been changed.

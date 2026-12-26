# RiskNexus Phase 08B staging and release gates

This is historical Phase 08B evidence. Only the [₹0 runbook](phase08c/STAGING_RUNBOOK.md) and [Phase 08D release decision](phase08d/VITE_MIGRATION_REPORT.md) apply to future deployments. The historical private-ML draft has been replaced by authenticated public Free inference.

| Decision | Verdict | Basis |
|---|---|---|
| Local candidate with pinned ML dependencies | **GO** | Clean production frontend and API dependency installs, isolated workflows, Linux inference and synthetic MongoDB recovery. |
| Hosted staging | **NO-GO for deployment today** | A staging blueprint and runbook are prepared. Provisioning, spend and deployment require developer approval. Hosted verification is pending. |
| Production | **NO-GO** | The current unpinned ML install fails. Hosted staging, dependency acceptance, production index/recovery evidence and stable rollback artifacts are open. |

This review started at `4f8c9e2` on `improvement/phase-01-audit`. Phase 08A's application source was unchanged. The repository has no local `AGENTS.md` file. The instructions supplied in chat governed the work. Seven pre-existing untracked files remained outside this change. No remote Git, Render instance, production database or Gemini API access took place.

## 1. CRA decision

The fresh full and omit-dev client scans each reported 35 entries including 16 high. The backend omit-dev scan returned zero. A non-forced scripts-disabled lockfile-only fix in a scratch copy left the client lockfile byte-for-byte unchanged and retained all 35 entries. The [CRA assessment](CRA_RELEASE_RISK.md) maps the affected packages, advisory conditions, fixes, compatibility requirements and release decisions. A written security decision and verified build isolation are required before production. CRA migration remains a separate approval.

## 2. Staging configuration and Linux startup

The root Render blueprint describes two public web services and a static SPA. It uses `npm install`, leaves Node and Python selection implicit, points cross-service URLs at existing service names, and checks the API's database readiness alone. The ML service has no GET health route and can listen even if model loading fails.

Phase 08B validated staging Blueprint syntax locally. Node 22.24.0 passed a clean production API install and optimized SPA build on Linux with npm 10.9.9. Local Gunicorn verification used Python 3.12.3. The [current staging Blueprint](phase08b/render-staging.yaml) uses distinct service names, manual deploys, Free web services, authenticated ML, shared Python pins and Vite's static output. Follow the current runbook for service wiring and cost safeguards. [Blueprint setup](https://render.com/docs/infrastructure-as-code)

- Use a separate MongoDB database or cluster with a staging-only principal and network rules. Use generated test accounts and synthetic risk text. Seed a manager in the isolated database and confirm public registration still creates employees. Keep tokens, collection dumps and fixture passwords out of logs and artifacts.
- Deploy ML, API and SPA in that order for the recorded candidate SHA. Follow the current runbook for HTTPS and authenticated ML verification. Check API liveness and readiness, SPA direct-route reload and actual allowed/unlisted Origin preflights. Verify client-IP attribution and quota behavior separately. [Render health checks](https://render.com/docs/health-checks)

**Linux result.** The clean unpinned install on Ubuntu WSL2 x86-64 with Python 3.12.3 resolved scikit-learn 1.10.0. The model was serialized with 1.9.0 and failed to load under 1.10.0 with a constructor argument error. The saved-model test returned 500. A fresh environment constrained to scikit-learn 1.9.0 passed `pip check` and all four Flask tests. Gunicorn 27.0.1 started with the blueprint bind command. A valid synthetic prediction returned 200 directly and through the manager API. An empty JSON request returned 400 directly. Phase 08B recorded the working versions in a separate staging requirements file while the root blueprint still installed unpinned requirements. Phase 08C consolidated these versions in [the shared requirements file](../../ml/requirements.txt). The model SHA-256 is `946cdfe5ce770dfb3831448d535558e47ec6f39c8d0095417505f4f219463bc4`. [scikit-learn persistence compatibility](https://scikit-learn.org/stable/model_persistence.html#security-maintainability-limitations)

## 3. MongoDB indexes and recovery

MongoDB 7.0.24 was run on loopback with isolated synthetic data. The real Mongoose startup initialized all declared indexes. The fixture exercised duplicates before creation and after creation, legacy documents without a submission key, equal keys for different owners, explicit null and TTL expiry. There are five declared secondary indexes across the three collections.

| Collection and key | Requirement and observed behavior |
|---|---|
| `users {email:1}` | Unique, already declared in the historical schema. Duplicate data rejected the build and later writes. Exact login lookup examined one key and one document. Check exact duplicates, missing or null values, non-string values and trim/lowercase collisions because application normalization does not rewrite legacy BSON. |
| `risks {createdBy:1, submissionKey:1}` | Partial unique with `submissionKey: {$exists:true}`. Many older documents without the field coexist. Explicit null participates, so duplicate null keys for one owner are rejected. Check duplicate owner/key pairs including null, malformed ownership and invalid or mismatched submission hashes for present keys. |
| `risks {createdBy:1, createdAt:-1}`, `{assignedTo:1, createdAt:-1}` | Employee visibility uses both indexes and a sorted merge. The legacy scan examined 2,000 documents for 200 matching risks. The indexed fixture, with one additional matching keyed risk, examined 201 documents and 251 keys for 201 risks. Check BSON ObjectId references and date types. Legacy missing assignment and status are supported by the application. |
| `authwindows {expiresAt:1}` | TTL with expiry set to 0 seconds after the stored date. The local TTL monitor was accelerated to one second and removed the expired test row while the future row survived. Verify the BSON Date type, deployed TTL behavior and storage impact. TTL cleanup is asynchronous. |

The manager register still used collection scans. Recent and filtered score plans each examined 2,002 documents. The filtered cursor matched 1,111 documents before pagination. The evidence excludes hosted load and production distributions. [Local index, explain and restore evidence](phase08b/mongo-evidence.json) · [MongoDB unique indexes](https://www.mongodb.com/docs/manual/core/index-unique/) · [MongoDB TTL indexes](https://www.mongodb.com/docs/manual/core/index-ttl/)

**Before any hosted index build**, have the database owner validate topology, version/FCV, privileged build identity versus runtime identity, existing index definitions including collation and options, legacy data shape, duplicates, disk headroom and replica lag. Mongoose startup waits for model initialization and may build missing indexes. Prebuild and verify under the approved database process before starting the candidate in production. Rehearse the startup identity on prebuilt indexes and agree on an explicit index-creation policy if the runtime identity cannot create them. Use an approved conflict-resolution plan before any corrective writes. Capture sanitized counts and explain summaries. Monitor build duration, failures and write latency. Unique-index conflicts can prevent API startup. Readiness alone cannot certify the hosted rollout. [MongoDB index builds](https://www.mongodb.com/docs/manual/core/index-creation/)

**Recovery rehearsal passed locally.** With writes stopped, Database Tools 100.13.0 ran `mongodump --db` to a compressed archive and `mongorestore --nsInclude --nsFrom --nsTo --stopOnError` into a new database. All 20 users, 2,002 risks, one active quota counter and all indexes matched. A duplicate keyed risk was rejected in the restore. The test used a standalone server and lasted within the active counter's expiry. Hosted recovery still requires an approved backup or point-in-time recovery method, compatible restore target, encryption and access controls, RPO/RTO, write quiescence or a consistent snapshot, recovery timing and reconciliation of writes after the recovery point. Verify counts, ownership, constraints and application reads in a separate target before cutover. Preserve additive indexes during application rollback by default. Review old writer compatibility because uniqueness still applies and TTL deletion cannot be reversed by rolling back application code. Rehearse older API login and writes against the new indexes. [mongodump](https://www.mongodb.com/docs/database-tools/mongodump/) · [mongorestore](https://www.mongodb.com/docs/database-tools/mongorestore/)

## 4. Integration and Gemini

The clean Windows builds used Node 22.22.2 and npm 10.9.7. The backend used a production-only install and the real startup entry point. The optimized static SPA was built with the loopback API base and served with a history fallback. The existing API suite passed all 13 subtests on isolated MongoDB, covering auth, roles, ownership, scoring, status, pagination, filtering, sorting, conflicting writes, quota recovery and offline or malformed advisories. Both React tests passed for account lookup errors and role changes.

Chromium ran 14 direct route visits at 390 px with no uncaught page errors or measured overflow. Register paging passed at 390, 768 and 1440 px, including keyboard navigation and filtered-page recovery after a status mutation. Firefox passed sign-in, manager dashboard and register smoke checks. The browser and HTTP workflows covered registration, employee CRUD and visibility, manager assignment and status, and advisory behavior against the live local API and the Linux model. A separate Chromium check injected an account lookup 503, verified the alert and retained session, then restored the live route and saw HTTP 200 and the dashboard after refresh. Fixtures used synthetic identities and risk text. [Integration evidence](phase08b/integration-evidence.json)

**Live Gemini pending.** The disabled endpoint returned 503 and the API tests exercised mocked structured responses, invalid provider output, timeout and abort. Core release can proceed with Gemini disabled only if the release owner accepts that scope. Enabling Gemini requires this rehearsal:

1. Obtain developer approval for temporary staging credential configuration and the exact external requests and spend. Obtain the provider/data owner's approval for the staging project, data handling and region. Verify the deployed SDK and whether the `gemini-flash-latest` alias and API remain supported for that project, plus quotas and pricing. Use a separate limited staging key, one approved invocation, and monitoring for request count and cost. Keep the key in the API secret store and never export it to the frontend or logs. [Gemini models](https://ai.google.dev/gemini-api/docs/models) · [Pricing](https://ai.google.dev/gemini-api/docs/pricing) · [Terms](https://ai.google.dev/gemini-api/terms)
2. With the key unset, verify the manager receives the disabled message and employee/anonymous requests receive 403/401 without provider calls. Create an approved synthetic operational risk, such as a simulated delay receiving fictional office supplies, with no real people, organizations, identifiers or incident details.
3. Enable only on staging after approval. As the staging manager, make one request to `POST /api/risks/:id/ai-assessment`. Require a 200 with summary, potential impact and 3–5 mitigations, readable rendering and unchanged saved risk fields and status. Record the API commit, provider model or alias, latency, request count and billing check. Stop after failure and diagnose via sanitized metadata. Use mocks for failure and cancellation coverage. A canceled request may still consume provider resources.
4. Restore the approved disabled configuration. Verify 503 again, confirm quota/billing and handle the staging key under the approved credential lifecycle.

## 5. Rollback readiness

**Hosted rollback readiness is unverified.** The authorized evidence identifies repository commits only. The available cached Git refs and the URLs in the blueprint do not identify deployed versions.

| Target | Evidence required from the release owner |
|---|---|
| Frontend | Previous stable SHA and Render deploy ID, preserved static artifact with its embedded API base, hash, availability and SPA rewrite/cache configuration. |
| Backend | Previous stable SHA and deploy ID, preserved artifact, Node runtime and dependency provenance, start command, readiness path and compatible DB/API contract. |
| Flask | Previous stable SHA and deploy ID, preserved Python runtime/dependency manifest, start command and model hash, plus a known synthetic prediction. |
| Configuration and data | Approved config baseline, environment-group versions and secret references, API base/URLs, CORS/proxy settings, service plans, DB backup identifier and restore coverage. Keep actual secret values in the approved secret store. |

For rollout, use ML → API → SPA and verify the prior SPA still works against the new API before changing the frontend. Agree on rollback thresholds, watch window and operator before promotion. Trigger rollback for authorization or data integrity defects, failure of a core workflow, sustained readiness loss or sustained breach of agreed error/latency limits. Escalate evidence of unauthorized access under the incident process. Pause auto-deploy and record deploy IDs. Restore the prior frontend before reverting API if the new SPA depends on the new API. Restore the compatible API and ML pair, switching ML first when the old API requires it and the current API can tolerate it. Use a controlled maintenance window if no mixed version is safe. Restore saved configuration explicitly as required. Render artifact rollback does not restore every setting, including SPA redirects/rewrites. Database restoration is a separate approved operation. [Render rollbacks](https://render.com/docs/rollbacks)

Post-rollback, verify the exact deployed artifacts, HTTPS, SPA direct routes, allowed origin, API live/ready and indexes, role and ownership denials, employee and manager smoke flows, and a synthetic ML prediction. Verify the intended Gemini setting and that error and latency levels recover. Practice rollback of the compatible set in staging before calling it ready.

## 6. Approvals and open gates

| Approval | Exact scope |
|---|---|
| Developer · Git | Push the named candidate branch and commit. Separately authorize opening the PR and merging the exact reviewed result into the confirmed stable branch after checks. Confirm auto-deploy behavior before any push or merge that could trigger deployment. |
| Developer · Render staging | Create the staging services and database, grant scoped access, approve plans and spend, and deploy the named candidate to staging. Authorize staging credential configuration explicitly. |
| Developer and database owner · Production data | Authorize read-only inventory and private, sanitized evidence first. Separately approve any backup, index build, conflicting-data correction, recovery or cutover with the operations and target DB identified. |
| Security owner · CRA | Accept residual risk with documented controls and expiry, or require verified remediation. Developer approval is required for the separate CRA migration. |
| Developer and provider/data owner · Gemini | Approve staging project, data, credentials, request limit, spend and cleanup before calling the provider. Obtain separate approval for production enablement. |
| Developer and release owner · Production | Authorize the exact production configuration and candidate, deployment order, release window, backout authority and expected post-release checks. Require hosted staging sign-off, a reproducible and compatible ML release, approved DB plan, identified and rehearsed rollback artifacts, and an explicit Gemini-off or enabled decision. |

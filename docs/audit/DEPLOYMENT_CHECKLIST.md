# RiskNexus deployment and rollback checklist

Remote steps are pending explicit developer approval.

Use the [₹0 staging runbook](phase08c/STAGING_RUNBOOK.md) for deployment steps, provider limits, environment configuration and charge prevention. Use the [Phase 08B release gates](PHASE_08B_RELEASE_GATES.md#3-mongodb-indexes-and-recovery) for the index and recovery rehearsal evidence. Current changes and verification are in the [Phase 08D report](phase08d/VITE_MIGRATION_REPORT.md).

## 1. Establish the release and rollback targets

- [ ] Release owner records the currently deployed Git SHA, deploy ID, artifact availability, domains, runtime and health path for each Render service. Verify the actual stable branch, remote tip and auto-deploy or preview behavior. Save approved configuration metadata separately without recording secret values in this report.
- [ ] Confirm one compatible frontend/API/ML rollback set and rehearse its use in staging. Keep auto-deploy behavior under operator control so the stable merge cannot deploy services out of sequence.
- [ ] After approval, open a PR from `improvement/phase-01-audit` to the confirmed stable branch. Compare against the fresh remote tip. Resolve divergence on the candidate if needed and rerun checks. Require review, CI and staging verification of the intended merge result before production promotion.

## 2. Verify configuration and MongoDB

- [ ] Confirm the effective Node and Python versions and dependency integrity. The blueprints pin Node 22.24.0 and Python 3.12.16, use npm ci for Node services and install the shared pinned ML requirements. Record the model SHA-256 and verify Linux model startup. [Render Node version selection](https://render.com/docs/node-version)
- [ ] Build the frontend with `VITE_API_URL` set to the target public HTTPS API origin without `/api`. Serve the Vite `build` directory and check the SPA rewrite to `/index.html` and direct-route reload.
- [ ] Set API `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `ML_SERVICE_URL` and platform `PORT`. Use a random production signing secret of at least 32 bytes. Preserve the signing secret across a routine deploy if session continuity is required. Configure `TRUSTED_PROXY_CIDRS` only after confirming ingress trust and header rewriting. Verify actual CORS and observed client-IP quota behavior.
- [ ] Confirm ₹0 capacity on a Hobby workspace without a payment method. Use Render Free web services and an Atlas Free cluster. Set the same environment-specific `ML_SHARED_TOKEN` on Express and Flask and use the ML service's public HTTPS origin. Require anonymous inference to return 401. Use the public readiness path to verify deployment health.
- [ ] Leave Gemini disabled until the unbilled Free project, concrete eligible model, credentials and data handling are approved. Configure the key only on the API. Verify disabled and quota-exhausted behavior and use approved synthetic text for any live verification.
- [ ] Database owner rehearses connectivity, DNS, TLS, network rules and least privilege in staging. Verify backups and restore in isolation. Check existing index definitions, uniqueness conflicts, privileges and storage/replication impact before approving rollout.
- [ ] Explicitly verify unique `users.email`, partial unique `risks.{createdBy:1, submissionKey:1}` for present submission keys, `risks.{createdBy:1, createdAt:-1}`, `risks.{assignedTo:1, createdAt:-1}`, and the AuthWindow TTL index on `expiresAt` with zero-second expiry. Resolve conflicts under a separate authorized data plan. Rehearse the builds on representative staging volume, confirm responsible identity and automatic index behavior, and monitor load during rollout. API readiness alone does not verify index presence. [MongoDB index builds](https://www.mongodb.com/docs/manual/core/index-creation/)

## 3. Stage, approve and release

1. Start the ML service with the blueprint's Gunicorn command and verified dependency set. Require ML readiness 200 and a known synthetic prediction through the API.
2. Start the API with isolated staging MongoDB and verify liveness, readiness, index presence, auth quotas, CORS and advisory fallback. Test the SPA against that API, including direct links, employee creation and ownership, manager dashboard and paging, assignment/status changes and mobile layouts. [Render health checks](https://render.com/docs/health-checks)
3. Record staging results, quota headroom and rollout/rollback identifiers. Obtain developer and release-owner approval for production and database-owner approval for index work. Obtain provider/data approval before enabling Gemini.
4. Release ML first if its deploy changes, then API, then SPA. Keep the old frontend until the new API passes checks for both the previous client contract and the paged register. If an upstream change breaks the old API, coordinate a maintenance window or stage a backward-compatible endpoint.
5. Confirm the deployed SHA per service. Run non-mutating post-release health and routing checks first. Use designated synthetic accounts and approved synthetic writes for workflow smoke tests only if authorized.

## 4. Monitor and roll back

- [ ] Assign a release operator and watch window. Agree on baseline and thresholds for API errors and p95 latency, readiness failures, auth quota anomalies, dashboard/register delays, database resource impact and ML/provider 503s. Omit secrets, bearer tokens and risk text from release logs.
- [ ] Roll back for core workflow failure, authorization or data-integrity defects, or sustained breach of agreed thresholds. Escalate suspected unauthorized access immediately under the incident plan.
- [ ] With approval, pause automatic deploys and record the failed deploy IDs. If the new frontend is live, restore the previous frontend first so it does not depend on endpoints missing from the old API. Restore the matching API and ML artifacts as needed. Recheck environment groups, start commands, API base and health paths because artifact rollback restores only selected settings. [Render rollback behavior](https://render.com/docs/rollbacks)
- [ ] Preserve additive indexes and writes by default. An application rollback does not restore MongoDB. If data restoration is necessary, coordinate write handling, recovery point and reconciliation under a separately approved database procedure.
- [ ] Repeat version, readiness, authorization and workflow checks. Confirm metrics recover before resuming auto-deploys or traffic. Keep the candidate blocked until the failure is resolved.

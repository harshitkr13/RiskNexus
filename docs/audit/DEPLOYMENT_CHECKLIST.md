# RiskNexus deployment and rollback checklist

Remote steps are pending explicit developer approval.

Use the [Phase 08B release gates](PHASE_08B_RELEASE_GATES.md) for the isolated staging configuration, tested model dependency set, MongoDB preflight and recovery rehearsal, provider procedure and per-action approvals. The production blueprint's unpinned Python install failed the Linux model load locally. Do not promote that configuration.

## 1. Establish the release and rollback targets

- [ ] Release owner records the currently deployed Git SHA, deploy ID, artifact availability, domains, runtime and health path for each Render service. Verify the actual stable branch, remote tip and auto-deploy or preview behavior. Save approved configuration metadata separately without recording secret values in this report.
- [ ] Confirm one compatible frontend/API/ML rollback set and rehearse its use in staging. Keep auto-deploy behavior under operator control so the stable merge cannot deploy services out of sequence.
- [ ] After approval, open a PR from `improvement/phase-01-audit` to the confirmed stable branch. Compare against the fresh remote tip. Resolve divergence on the candidate if needed and rerun checks. Require review, CI and staging verification of the intended merge result before production promotion.

## 2. Verify configuration and MongoDB

- [ ] Confirm supported Node versions on the API and frontend build services. Record effective runtime and npm versions. Verify lockfile-based clean installs. The current blueprint uses npm install. Adopt npm ci only in an approved configuration change. Verify Linux Python, the installed dependency set and the model artifact. [Render Node version selection](https://render.com/docs/node-version)
- [ ] Build the frontend with `REACT_APP_API_URL` set to the target HTTPS API base without `/api`. Check the SPA rewrite to `/index.html` and direct-route reload.
- [ ] Set API `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `ML_SERVICE_URL` and platform `PORT`. Use a random production signing secret of at least 32 bytes. Preserve the signing secret across a routine deploy if session continuity is required. Configure `TRUSTED_PROXY_CIDRS` only after confirming ingress trust and header rewriting. Verify actual CORS and observed client-IP quota behavior.
- [ ] Leave Gemini disabled until its provider, credentials and data handling are approved. Configure the key only on the backend. Validate the disabled flow first and use approved synthetic text for live verification.
- [ ] Database owner rehearses connectivity, DNS, TLS, network rules and least privilege in staging. Verify backups and restore in isolation. Check existing index definitions, uniqueness conflicts, privileges and storage/replication impact before approving rollout.
- [ ] Explicitly verify unique `users.email`, partial unique `risks.{createdBy:1, submissionKey:1}` for present submission keys, `risks.{createdBy:1, createdAt:-1}`, `risks.{assignedTo:1, createdAt:-1}`, and the AuthWindow TTL index on `expiresAt` with zero-second expiry. Resolve conflicts under a separate authorized data plan. Rehearse the builds on representative staging volume, confirm responsible identity and automatic index behavior, and monitor load during rollout. API readiness alone does not verify index presence. [MongoDB index builds](https://www.mongodb.com/docs/manual/core/index-creation/)

## 3. Stage, approve and release

1. Start the ML service with the blueprint's Gunicorn command and verified dependency set. Confirm the model loads and returns a known synthetic prediction. A listening process may still lack a loaded model.
2. Start the API with isolated staging MongoDB and verify liveness, readiness, index presence, auth quotas, CORS and advisory fallback. Test the SPA against that API, including direct links, employee creation and ownership, manager dashboard and paging, assignment/status changes and mobile layouts. [Render health checks](https://render.com/docs/health-checks)
3. Record staging results and the rollout/rollback identifiers. Obtain developer and release-owner approval for production, database-owner approval for index work, and security-owner acceptance or remediation of CRA tooling risks. Obtain provider/data approval before enabling Gemini.
4. Release ML first if its deploy changes, then API, then SPA. Keep the old frontend until the new API passes checks for both the previous client contract and the paged register. If an upstream change breaks the old API, coordinate a maintenance window or stage a backward-compatible endpoint.
5. Confirm the deployed SHA per service. Run non-mutating post-release health and routing checks first. Use designated synthetic accounts and approved synthetic writes for workflow smoke tests only if authorized.

## 4. Monitor and roll back

- [ ] Assign a release operator and watch window. Agree on baseline and thresholds for API errors and p95 latency, readiness failures, auth quota anomalies, dashboard/register delays, database resource impact and ML/provider 503s. Omit secrets, bearer tokens and risk text from release logs.
- [ ] Roll back for core workflow failure, authorization or data-integrity defects, or sustained breach of agreed thresholds. Escalate suspected unauthorized access immediately under the incident plan.
- [ ] With approval, pause automatic deploys and record the failed deploy IDs. If the new frontend is live, restore the previous frontend first so it does not depend on endpoints missing from the old API. Restore the matching API and ML artifacts as needed. Recheck environment groups, start commands, API base and health paths because artifact rollback restores only selected settings. [Render rollback behavior](https://render.com/docs/rollbacks)
- [ ] Preserve additive indexes and writes by default. An application rollback does not restore MongoDB. If data restoration is necessary, coordinate write handling, recovery point and reconciliation under a separately approved database procedure.
- [ ] Repeat version, readiness, authorization and workflow checks. Confirm metrics recover before resuming auto-deploys or traffic. Keep the candidate blocked until the failure is resolved.

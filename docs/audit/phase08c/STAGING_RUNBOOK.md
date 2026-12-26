# ₹0 Render staging runbook

Use the [staging Blueprint](../phase08b/render-staging.yaml) in a separate environment for a synthetic rehearsal. The [root Blueprint](../../../render.yaml) uses the same free service classes. The project budget is ₹0 per month. Hosting and Git operations remain approval-gated.

## Free infrastructure and billing safeguards

| Service | Approved design | Limits to verify before use |
|---|---|---|
| React/Vite | Render Free Static Site, provider domain and managed HTTPS | Hobby includes 5 GB outbound bandwidth and 500 standard build minutes per workspace per month. Use manual builds for reviewed commits and leave previews disabled. |
| Express and Flask/Gunicorn | Two Render Free Web Services with provider domains and managed HTTPS | They share 750 free instance-hours per workspace per calendar month with any other free web services. Either service can sleep after 15 idle minutes and can take around a minute to return. No paid private service, disk or artificial keep-alive. |
| MongoDB | Atlas Free, separate staging project and cluster | One Free cluster per project, 0.5 GB including indexes, up to 100 operations/s and 500 connections. Atlas documents 10 GB in and 10 GB out per rolling seven days. Shared quotas and no managed backups limit capacity and recovery guarantees. |
| Gemini | Off by default. Optional Gemini Developer API Free project with no linked billing | Eligibility, model availability and limits vary. Check exact requests/minute, tokens/minute and requests/day in AI Studio for the intended Free project and model after approval. A 429 is advisory unavailability and does not block core risk workflows. |

Use an already authorized Hobby workspace that the owner confirms has **no payment method** and enough free allowances. Without a payment method, Render suspends free services when the bandwidth allocation runs out and pauses builds when build minutes run out. A Hobby plan alone can incur overages when payment is available. Leave payment methods and billing settings untouched. When the required free-only state cannot be verified, stop and use the local synthetic preview. No credits, paid upgrades, paid domains or paid monitoring. Verify free-tier terms again before provisioning. [Render free limits](https://render.com/docs/free) · [Render Static Site allowances](https://render.com/hosting/static-sites) · [Atlas Free limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) · [Gemini billing](https://aistudio.google.com/docs/billing) · [Gemini rate limits](https://aistudio.google.com/docs/rate-limits)

## Environment values

| Variable | Configure in | Developer source | Local example |
|---|---|---|---|
| MONGO_URI | API secret environment | Atlas Free connection URI with TLS, scoped database user and the environment's database name | API loopback example |
| JWT_SECRET | API secret environment | Unique value generated in the approved secret manager, at least 32 bytes | API blank placeholder |
| CLIENT_ORIGIN | API environment | Exact HTTPS origin of the environment's SPA, no trailing slash | API localhost |
| ML_SERVICE_URL | API environment | Exact HTTPS origin of the environment's Free ML web service from Render | API localhost |
| ML_SHARED_TOKEN | **API and Flask secret environments** | One random 32-byte value encoded as 64 lowercase hex characters per environment. Copy the same value into both services. Use distinct staging and production keys. | API blank placeholder. Export to the local Flask process separately. |
| VITE_API_URL | SPA build environment | Public HTTPS API origin with no trailing slash or /api suffix | Client localhost |
| NODE_VERSION, NODE_ENV, PYTHON_VERSION, PORT | Applicable server/build environment | Blueprint pins Node 22.24.0 and Python 3.12.16, sets production mode on API and uses Render-assigned PORT | API PORT only |
| GEMINI_FREE_TIER_ENABLED, GEMINI_API_KEY, GEMINI_MODEL | API environment and secret store | Leave false and leave key/model unset. An authorized operator can attest the unbilled Free project, obtain its restricted key and choose a concrete Free model ID. | API false and blank placeholders |
| TRUSTED_PROXY_CIDRS | Optional API environment | Leave unset until trusted ingress ranges and forwarded-header rewriting are verified | API commented placeholder |

The old public CRA name was REACT_APP_API_URL. Replace it with VITE_API_URL only for the Vite artifact. Vite exports this one configured API origin. Keep DB, JWT, ML and Google credentials out of the frontend build project. Do not read or copy production secrets into staging.

## Procedure after approval

1. Record the reviewed SHA, staging project, intended region and approved Git push separately from provisioning and deployment. Verify the Hobby workspace is suitable for strict ₹0 operation. Verify no production subscriber or Blueprint sync can deploy from the candidate push. Use the staging Blueprint path in a separate project, with its auto-sync and service auto-deploy disabled. Review the planned service types, plans and absence of add-ons before applying anything. If an earlier private or paid resource exists, stop for explicit disposition and use an approved free counterpart.
2. Prepare a separate Atlas Free project and scoped synthetic database. Allow only the API's published outbound region CIDRs and approved operator access. They are shared ranges, so TLS and scoped database credentials remain important. Never broaden ingress globally as a workaround. Verify DB connectivity, five application indexes and restore to an isolated namespace. Use operator-initiated logical exports with writes stopped. Atlas Free lacks managed backup/PITR. If Atlas is unavailable or quotas prevent the rehearsal, use disposable local MongoDB for verification. [Render outbound ranges](https://render.com/docs/outbound-ip-addresses) · [MongoDB dump procedure](https://www.mongodb.com/docs/database-tools/mongodump/)
3. Obtain the assigned free HTTPS origins. Set the API's ML and browser origins and the frontend's API origin. Configure distinct environment credentials in the appropriate services. Apply manually in **ML → API → SPA** order, or let initial provisioning assign origins before validating and redeploying the affected staging services. Leave Gemini disabled and verify no paid Gemini project is configured.
4. Verify ML readiness returns 200 while configured, that direct prediction without the bearer secret returns 401, and that the manager API receives a prediction through the authenticated server-to-server route. Credential format and model load are readiness prerequisites. The Express API allows HTTPS for hosted ML and refuses redirects; loopback HTTP is available locally. Rotate API and ML secrets together under approved change control and expect temporarily unavailable advisories if they mismatch.
5. Test API liveness/readiness, allowed and unlisted Origin preflights, SPA deep-link refresh and asset loads. Run employee and manager flows with synthetic accounts. Check ownership and manager-only actions, risk score and status, a 25-row register page, filters and sorting. Check the disabled Gemini 503. Rehearse the first user request after natural idle and verify useful failure states and manual retry if either cold start exceeds the bounded timeout. The ML UI allows one retry for transient failures on a user-initiated prediction. Quota 429 gets a separate message and no automatic retry. Core risk CRUD remains independent of advisory availability. Never schedule warming requests.
6. Record resource plans, effective runtimes, deploy IDs, memory, quota headroom and rollback artifacts using the provider dashboard. Stop the rehearsal and wait for reset if usage limits are reached. Durable uptime, paid-tier performance and point-in-time recovery cannot be guaranteed with this design. The zero-cost fallback for prolonged suspension is a local synthetic demo.

Gemini may only be enabled after separate approval for the unbilled Free project, model, region and synthetic data. Use a Free project that cannot fall through to billed usage. The application flag is an operator opt-in and cannot independently attest Google Cloud billing state. Where the Free tier is unavailable or terms preclude the intended use, leave Gemini disabled. [Gemini pricing](https://aistudio.google.com/docs/pricing) · [Gemini terms](https://aistudio.google.com/docs/terms)

See the [Phase 08D report](../phase08d/VITE_MIGRATION_REPORT.md) for current verdicts and rollback steps.

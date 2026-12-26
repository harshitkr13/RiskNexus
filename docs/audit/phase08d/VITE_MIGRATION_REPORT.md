# RiskNexus Phase 08D release verification

| Environment | Verdict |
|---|---|
| Local candidate | **GO** with a disposable database, authenticated local ML and Gemini disabled. [Verified production preview](http://localhost:3168/) |
| Hosted staging | **NO-GO pending approval and verification.** The ₹0 configuration is prepared. Confirm free-only account state, quota headroom, HTTPS, actual service limits and recovery in approved isolated staging. |
| Production | **NO-GO.** Hosted verification, production data/index and recovery approvals, and a rehearsed stable rollback set are open. Free-tier uptime and managed point-in-time recovery cannot satisfy a production SLA. |

## Migration and dependencies

The baseline is `fef4c05` on `improvement/phase-01-audit`. The Vite migration is `ade7a49` and the Free hosting service changes are `3628396`. The React 18.3.1, React DOM 18.3.1 and React Router 7.18.8 resolutions stayed the same. Components containing JSX use the `.jsx` extension. The React routes, page rendering and API contracts for users and risk management are preserved. Vite uses a root HTML entry, the existing favicon files under `public/`, the same `build/` directory and the existing Render SPA rewrite. Local development stays on localhost port 3000 and uses the public API origin through CORS.

Vite **8.4.6**, `@vitejs/plugin-react` **6.4.0**, Vitest **5.1.2** and jsdom **31.3.0** replaced CRA's build and test stack. ESLint, its flat-config base rules, React, Hooks, JSX accessibility plugins and browser globals are explicit development dependencies. Both dashboard tests retained their original assertions. JSX accessibility and hook rules run separately in `npm run lint`. ESLint 9.39.5 was retained for the declared React and JSX accessibility plugin peer ranges and is end-of-life. It is a development/build dependency with zero reported findings in the current scan. Moving the linter and lint plugins to supported peers remains maintenance work. Vite 8's default target is Chrome and Edge 111+, Firefox 114+ and Safari 16.4+. These minimum versions and Safari were not directly tested in this phase. [Vite compatibility](https://vite.dev/guide/) · [Vite browser targets](https://vite.dev/guide/build#browser-compatibility) · [ESLint lifecycle](https://eslint.org/version-support/)

Removed `react-scripts`, its embedded Jest, the Webpack development server and middleware, CSS/SVG loader and optimizer chains, the legacy Workbox/Terser/serializer branches and three CRA-specific overrides. Lockfile package records fell from 1,298 to 365, counting the root record and optional platform variants. The retained jsdom is explicitly for tests.

## Security and artifact comparison

| npm audit scope | CRA critical / high / moderate / low | Vite critical / high / moderate / low | Total |
|---|---:|---:|---:|
| Complete client tree | 0 / 16 / 10 / 9 | 0 / 0 / 0 / 0 | **35 → 0** |
| Client with dev dependencies omitted | 0 / 16 / 10 / 9 | 0 / 0 / 0 / 0 | **35 → 0** |

The baseline counts come from the Phase 08C scan at the baseline lockfile. Both new scans completed against the migrated lockfile. The removed paths include Webpack dev server source-exposure and middleware advisories, CRA's SVG/selector and nested PostCSS chains, CSS-minimizer and Workbox serializer paths, and the bundled Jest 27 proxy chain. The CRA risk inventory records the original paths. The zero counts are advisory results for the installed graph and registry snapshot. Keep dependency scanning and trusted-build isolation. [CRA path inventory](../CRA_RELEASE_RISK.md)

Both optimized Linux builds used the same public loopback API origin. Sizes below are KiB, gzip level 9 over emitted JavaScript and CSS. Startup is the HTML entry's script and stylesheet. Totals include the two lazy manager routes and exclude source maps, icons and HTML.

| Asset group | CRA gzip KiB | Vite gzip KiB |
|---|---:|---:|
| Startup JavaScript | 70.81 | 65.00 |
| Startup CSS | 3.59 | 3.42 |
| Startup combined | 74.39 | 68.41 |
| All emitted JavaScript and CSS | 80.76 | 74.05 |

The startup payload fell 8.0%, and total JavaScript and CSS fell 8.3%. Both builds emitted six JavaScript/CSS files. The Vite artifact contains static HTML, hashed JavaScript/CSS and the four public icons. It publishes neither source maps nor a service worker. No server code or environment files were published. The CRA artifact contained source maps and an asset manifest.

## Environment and ₹0 deployment

| Previous | Current | Location and purpose |
|---|---|---|
| `REACT_APP_API_URL` | `VITE_API_URL` | `client/.env.example`, local shell and both Render static sites. Public API origin without an API path or trailing slash, from the approved Express service. Example `http://localhost:5000`. Restart Vite or rebuild after changing it. |
| `%PUBLIC_URL%` | Root-relative public icon paths | The root HTML entry serves icons that Vite copies from `client/public`. No environment placeholder is needed. |
| CRA-injected `NODE_ENV` | Vite mode-specific build defaults | No frontend runtime use remains. API production mode is configured separately. |

The frontend config publishes only the named API origin. A clean production build populated synthetic MongoDB, JWT, ML, Gemini and arbitrary Vite-prefixed marker variables. Those markers were absent from the artifact, and the explicitly configured API origin was present. The frontend never receives the server ML credential.

Both [root](../../../render.yaml) and [staging](../phase08b/render-staging.yaml) blueprints passed local Render JSON Schema validation. Both specify a Render Free static SPA and two Render Free web services. Automatic service deploys are disabled. Render builds the frontend with a clean install, lint and Vite build. The ML Python requirements, Gunicorn command and readiness route remain in place, with credential configuration now part of readiness. Express sends `ML_SHARED_TOKEN` in an authorization header over HTTPS to the public Flask service and refuses redirects. Flask checks the token before parsing predictions. Readiness stays public and reports status only. An anonymous direct prediction returned 401 locally. Public ingress can still wake the service or consume network quota.

Gemini defaults to disabled. Enabling it requires an approved Free project without billing, a restricted key and concrete eligible model. The app's opt-in cannot verify account billing state. Quota failures return 429 for advisories; service failures return a bounded unavailable response. Core risk workflows remain independent of the optional advisers. The existing user-triggered ML retry handles transient failures only. No keep-alive was added.

The [₹0 runbook](../phase08c/STAGING_RUNBOOK.md) includes all secrets, rollout steps, quotas and cost safeguards. Render's Free limits are shared across both web services. Atlas Free recovery is limited to approved logical dump/restore. Free Gemini quotas depend on the model and project; no provider call or billing change was made. Confirm the chosen workspace has no payment method and that Free limits fit the rehearsal. Use the local preview if approved free services cannot satisfy demand.

## Functional and visual verification

| Check | Verified locally |
|---|---|
| Backend, ML and frontend | All 13 backend API subtests passed on isolated MongoDB 7.0.24, including ML credential/redirect/quota checks and disabled/limited Gemini. Six Flask tests passed on Linux Python 3.12.16, and Linux Gunicorn 27.0.1 served an authenticated Express prediction. Both React tests, ESLint with zero warnings, and a clean Linux Node 22.24.0/npm 10.9.9 production build passed. |
| Development and preview | Vite dev returned the nested route shell and JSX module. The real production preview returned 200 for nested refresh and favicon loading and rendered signed-in manager routes against the isolated API. |
| Chromium and Firefox | 42 Chromium route/viewport checks at 390, 768 and 1440 px, with no uncaught page errors or measured overflow. Firefox sign-in, manager dashboard and register smoke passed. Browser journeys covered both roles, ownership, create/edit/delete, manager assignment/state changes, overlapping edits, stale draft recovery, keyboard navigation, unknown routes and advisory feedback. API subtests covered replay idempotency and conflict handling. |
| 6,000 risks | The manager register rendered 25 rows on page one with two initial API calls, bounded paging and preserved filter state after mutations. The fresh Vite preview also returned 25 of 6,000 after a nested refresh. The dashboard used one summary request, returned totals for 6,000 and bounded its recent and priority lists to five each. The register's explain still examined 6,000 documents. |

Five CRA/Vite pairs were rendered against the same synthetic records and identical viewport settings. The pairs were inspected side by side and had zero pixel differences for the tested frames. This verifies only the captured views. [Machine-readable regression results](regression.json)

| View | CRA | Vite |
|---|---|---|
| Landing desktop 1440 px | [Before](screenshots/cra-home-1440.png) | [After](screenshots/vite-home-1440.png) |
| Employee workspace 390 px | [Before](screenshots/cra-employee-390.png) | [After](screenshots/vite-employee-390.png) |
| Manager register 390 px | [Before](screenshots/cra-manager-390.png) | [After](screenshots/vite-manager-390.png) |
| Manager register 768 px | [Before](screenshots/cra-manager-768.png) | [After](screenshots/vite-manager-768.png) |
| Manager register 1440 px | [Before](screenshots/cra-manager-1440.png) | [After](screenshots/vite-manager-1440.png) |

## Rollback and approvals

Keep the last CRA static artifact, its deploy ID, embedded API origin and rewrite metadata. The reproducible CRA source is `fef4c05`. To reconstruct that frontend in a separate checkout, run `npm ci` in its client directory and build with its original `REACT_APP_API_URL` setting. Verify the restored static artifact against the secured API and ML services. Restore only the frontend artifact for a Vite-specific failure. Keep the authenticated ML release for public ingress. The old ML artifact exposes anonymous prediction and cannot be restored on a public hosted endpoint. Take inference offline under an approved rollback if no compatible protected ML artifact exists. Inspect release state and recover databases only through their separately approved procedure.

Next approval is for the exact candidate branch push, then the isolated ₹0 staging resources, access and deployment. Confirm free plan and billing state before provisioning. Production database access, PR/merge, production deploy and any live Gemini access each require separate approval. Repository commits are local and the pre-migration rollback anchor remains reachable.

# RiskNexus architecture

~~~mermaid
flowchart LR
  Browser["React SPA"] -->|"HTTPS REST in hosted environments"| API["Express API"]
  API -->|"Mongoose"| DB[("MongoDB")]
  API -->|"JSON prediction request"| ML["Flask and scikit-learn"]
  API -->|"Optional assessment via SDK"| Gemini["Gemini"]
~~~

## Frontend and API

`client/src/App.js` owns public, employee and manager routes. It lazy-loads the manager dashboard and register. `Workspace.js` supplies navigation, skip link and route focus. Keep the CRA build's API base URL separate from runtime server secrets. The frontend's decoded JWT guides navigation. `server/middleware/auth.js` is the authority for access.

`server/server.js` configures Helmet, a configured CORS origin, JSON parsing and generic error responses. It starts listening after `config/db.js` connects and initializes the User, Risk and AuthWindow models. `GET /api/health` is liveness. `GET /api/health/ready` checks Mongoose connection state. Advisory services are optional for API readiness.

| API surface | Enforcement and behavior |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login` | bcrypt password hashes, forced employee registration, expiring HS256 JWT on login and shared IP quotas. Duplicate registration returns the same public response as a new registration. |
| `GET /api/auth/me` | Verifies token and current user. Account properties exclude the password hash. Role changes require a fresh frontend session. |
| `GET /api/risks`, `GET /api/risks/:id` | Managers can read organization-wide. Employees can read risks they created or were assigned. The compact `?view=register` projection serves the employee UI. |
| `POST /api/risks`, `PUT /api/risks/:id`, `DELETE /api/risks/:id` | Backend input validation and scoring. Report fields are editable by the creator. Deletion is allowed to the creator or a manager. Create supports idempotency. Edit supports version conflicts. |
| `PUT /api/risks/:id/assign`, `PUT /api/risks/:id/status` | Manager only. Assignment must target an employee. Changing the assignee sets Under Review. Status accepts the configured enum, including reopening. |
| `GET /api/users/employees` | Manager-only directory used by assignment controls. |
| `GET /api/risks/dashboard`, `GET /api/risks/register` | Manager-only views. Both use purpose-built projections. The legacy summary and list remain available. |
| `GET /api/risks/:id/ml-prediction`, `POST /api/risks/:id/ai-assessment` | Manager-only advisory requests. Neither persists a result or modifies the risk. |

JWTs expire after seven days. The server restricts verification to HS256, validates the user ID and reads the current role from MongoDB. The browser keeps its token in local storage. Signing out clears the local token. There is no server-side per-token revocation list. Removing a user or changing the user's role takes effect for protected requests through the database lookup. Login allows 40 attempts per IP per 15-minute fixed window, and registration allows 20. `middleware/authThrottle.js` uses an atomic counter and a TTL date in MongoDB.

## Data, retries and conflicts

| Collection | Fields and indexes |
|---|---|
| `users` | Normalized unique email, hashed password, name, role and timestamps. |
| `risks` | Reporter and optional assignee references, title, description, category, scoring inputs, score, severity, status, timestamps and version. A partial unique index covers reporter plus submission key. Reporter/date and assignee/date indexes support employee visibility queries. |
| AuthWindow | One counter per action, client IP and fixed window. MongoDB's TTL index removes expired rows. |

`NewRiskPage.js` sends an idempotency key. The API stores the key and a fingerprint of the validated submission with the risk. An identical retry returns the existing risk, and a different payload with the same key returns HTTP 409. The unique index arbitrates concurrent inserts. The guarantee lasts while the keyed risk exists. The API also accepts callers that omit the key.

`EditRiskPage.js` sends the loaded document version. Express rejects a stale version before changing fields. Mongoose optimistic concurrency also checks the version at save time. The manager endpoints use optimistic concurrency for overlapping saves. They do not require an expected version from the manager UI, so two sequential writes can both succeed against current state. The integration suite forces a same-record overlap and checks for one successful save and one conflict.

## Read paths

The dashboard uses a single aggregation for counts, a five-row recent list and a five-row priority list. Priority excludes resolved risks and includes High and Critical severity. Overall totals include resolved reports. Legacy missing status is treated as Open. The dashboard still scans the risks needed for organization-wide counts.

The manager register applies global title, category, status and severity filters before paging. It supports recent order and descending score order. Descending creation time and ID break ties. A facet returns the exact matching total and the selected rows, then user display names are populated for those rows. Default page size is 25 and the API maximum is 100. Offsets make previous/next navigation simple, with tradeoffs for deep pages and concurrent changes. Substring search and exact totals can still scan. The UI refreshes after writes, preserves filters and falls back to the last valid page if necessary.

## Advisory services

`ml/predict.py` loads the checked-in joblib artifact and accepts category, likelihood, impact, affected users, financial impact, regulatory impact, detection difficulty and prior incidents. The API maps stored fields to the Flask request and checks the binary prediction, priority label and 0–100 probability. The training script evaluates candidate classifiers. The result is a model estimate on historical patterns, with no claim of calibration on production data.

The ML request has a 60-second API deadline, and the SDK call configures a 30-second Gemini timeout. `useRiskAdvisory.js` coalesces clicks while a request is active and retries a temporary ML failure once. Navigation cancels browser work and Express aborts its outbound transport when the client disconnects. Vendor-side processing or billing after a disconnect is unverified. Gemini receives risk title, description and context. Provider consent, data handling and retention require separate approval before sending real reports.

## Deployment boundary

`render.yaml` describes static SPA routing, the backend readiness path and a Flask service run by Gunicorn. The local review used disposable data and exercised compiled assets, HTTP contracts and the saved ML model. Live Render, production database migrations and indexes, real proxy behavior and live Gemini remain unverified. See the [final readiness report](audit/FINAL_READINESS_REPORT.md).

# RiskNexus

RiskNexus is a web application for reporting and triaging operational risks. It gives employees a place to record an issue and its impact, and gives managers one register for comparing severity, assigning follow-up and tracking resolution.

## What you can do

| Role | Workflow |
|---|---|
| Employee | Register and sign in. Report a risk with a category, likelihood, impact and escalation inputs. View reports you created and risks assigned to you. Edit or delete your own reports. |
| Manager | Review organization-wide totals and unresolved high-priority risks. Search, filter and page through the register. Assign an employee, update status, resolve or reopen a report, and optionally request an advisory assessment. |

The server calculates **score = likelihood × impact**. Both inputs are integers from 1 to 5. Scores of 1–5 are Low, 6–11 Medium, 12–19 High and 20–25 Critical. Assignment to a different employee moves a report to Under Review. Managers can set Open, Under Review, In Progress or Resolved, including reopening a resolved report.

The local Flask service uses a saved scikit-learn pipeline to estimate escalation from structured features. The optional Gemini integration produces a summary, potential impact and mitigation suggestions. Both are manager-only advisories. The rule-based score and saved risk state are maintained independently.

## Architecture and security

The React 18 SPA uses React Router and Create React App tooling. It talks to an Express 4 API on Node.js. Mongoose persists users, risks and authentication rate counters in MongoDB. Express calls the Flask service over HTTP and optionally calls Gemini through Google's SDK. The repository includes a Render blueprint for the static frontend and two web services.

Public registration creates employee accounts. The API issues expiring JWTs and reloads the user's role from MongoDB on protected requests. Server-side checks enforce both role and record ownership. The frontend uses token claims for navigation. Passwords are hashed with bcrypt, and login and registration use MongoDB-backed rate limits.

[Architecture and data flow](docs/ARCHITECTURE.md) · [Security review](docs/audit/SECURITY_REVIEW.md)

## Screenshots

![RiskNexus landing page](docs/screenshots/home.png)

[Employee overview](docs/screenshots/employee.png) · [Manager dashboard](docs/screenshots/manager.png) · [Manager register on desktop](docs/audit/phase06b/register-1440.png) · [Manager register on mobile](docs/audit/phase06b/register-390.png)

## Run locally

Install Node.js **20.19.0 or newer**, npm, MongoDB and Python. The hosted blueprints pin Node 22.24.0 and Python 3.12.16. Use Python 3.12 for the pinned ML dependencies and a disposable local MongoDB database. Keep credentials in your shell or ignored local dotenv files.

Start MongoDB on loopback with an existing writable data directory. In PowerShell, for example:

~~~powershell
$mongoData = New-Item -ItemType Directory -Force "$env:TEMP/risknexus-mongo"
mongod --bind_ip 127.0.0.1 --dbpath $mongoData.FullName
~~~

Open a new terminal for each service, starting in the repository root.

~~~powershell
# Backend
cd server
npm ci
$env:MONGO_URI = 'mongodb://127.0.0.1:27017/risknexus_local'
$env:JWT_SECRET = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
$env:GEMINI_API_KEY = ''
npm start
~~~

~~~powershell
# Optional local ML service
cd ml
$mlVenv = Join-Path $env:TEMP risknexus-ml-venv
python -m venv $mlVenv
& "$mlVenv/Scripts/python.exe" -m pip install -r requirements.txt
& "$mlVenv/Scripts/python.exe" -m flask --app predict run --host 127.0.0.1 --port 5001
~~~

~~~powershell
# Frontend
cd client
npm ci
npm start
~~~

Open [localhost:3000](http://localhost:3000). The API defaults to port 5000 and its [readiness endpoint](http://localhost:5000/api/health/ready) returns HTTP 200 after API startup with an active MongoDB connection. The [ML readiness endpoint](http://localhost:5001/health/ready) returns HTTP 200 after the saved model loads. Use Gunicorn on Linux for the hosted entry point.

For a local manager demonstration, register a separate account in the UI. In a Mongo shell connected to the disposable database, replace the example address below with that account's address, then sign in again to obtain a manager token.

~~~javascript
use risknexus_local
db.users.updateOne({ email: "manager@example.test" }, { $set: { role: "manager" } })
~~~

### Environment variables

| Service | Variable | Purpose |
|---|---|---|
| API | `MONGO_URI`, `JWT_SECRET` | Required. Use a random signing secret. Production rejects secrets shorter than 32 bytes. |
| API | `PORT`, `CLIENT_ORIGIN` | Defaults to `5000` and `http://localhost:3000`. Set the actual frontend origin when hosting separately. |
| API | `ML_SERVICE_URL`, `GEMINI_API_KEY` | ML defaults to `http://localhost:5001`. Leave the Gemini key unset for local core workflows. Never expose it to the frontend. |
| API | `TRUSTED_PROXY_CIDRS` | Optional comma-separated trusted ingress addresses or CIDRs. Leave unset locally. Configure only where ingress overwrites forwarding headers. |
| Frontend | `REACT_APP_API_URL` | Defaults to `http://localhost:5000`. Use the API base URL without the `/api` suffix. Set before building. |
| ML | `PORT` | Optional for direct `python predict.py`, which defaults to 5001. The Flask CLI and Render Gunicorn command pass the port explicitly. |

### Tests and production build

Run the commands from the directories shown. The API suite launches its own temporary MongoDB server. Set `MONGOD_BINARY` to the executable path if it is outside PATH. `RISKNEXUS_TEST_TEMP` can point to an existing scratch directory with space for the database journal.

| Directory | Command |
|---|---|
| `server/` | `npm test` |
| `ml/` | `python -m unittest -v test_predict` using the environment with ML dependencies |
| `client/` | `node node_modules/react-scripts/bin/react-scripts.js test --watchAll=false --runInBand` |
| `client/` | `node node_modules/eslint/bin/eslint.js --no-eslintrc --config node_modules/eslint-config-react-app/index.js src --ext .js --max-warnings 0` |
| `client/` | `npm run build` after setting the build-time API URL |

Serve `client/build` as static assets with an `index.html` fallback for client-side routes. Keep API credentials on the backend. The [test report](docs/audit/TEST_REPORT.md) records the exercised cases and environments.

## Verified performance and limits

With 6,000 synthetic risks, the paged manager register transferred 25 risks on its first page. The risk response fell from 1,583,888 to 6,711 uncompressed bytes, and median navigation-to-rows time fell from 4.52 seconds to 354 milliseconds across three local Chromium samples per build. These figures describe the documented fixture and machine. [Benchmark methodology and raw evidence](docs/audit/PERFORMANCE_REPORT.md#phase-06b-manager-register-pagination)

The register still performs exact counts and can scan records for substring search. The employee register and assignment directory still load all visible entries. CRA has residual dependency advisories. Live Gemini, Render staging, production index rollout and screen-reader workflows remain unverified. Both Render blueprints use `ml/requirements.txt` to install the compatible environment for the checked-in ML artifact. [Current release assessment](docs/audit/RELEASE_READINESS_REPORT.md) · [Interview guide](docs/INTERVIEW_GUIDE.md)

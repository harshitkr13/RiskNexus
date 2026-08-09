# RiskFlow — Enterprise Risk Management System

A full-stack MERN application where employees report organizational risks and managers review, assign, track, and resolve them through a structured workflow — now with an integrated ML layer that provides predictive risk escalation assessment for managers.

---

## Table of Contents

- [Overview](#overview)
- [Project Principle](#project-principle)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Features](#features)
- [Role-Based Workflow](#role-based-workflow)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Risk Scoring Logic](#risk-scoring-logic)
- [Development Phases](#development-phases)
- [Future AI / ML Roadmap](#future-ai--ml-roadmap)

---

## Overview

Organizations face risks across data security, finance, operations, and compliance. RiskFlow provides a centralized platform where:

- **Employees** report risks with a title, description, category, likelihood, and impact
- The **backend automatically calculates** a risk score and severity level using a transparent rule-based formula
- **Managers** review all reported risks, assign them to employees, and track them through a structured status workflow
- A **Manager Dashboard** gives managers an at-a-glance overview of organizational risk health
- A **secure JWT-based authentication** system with role-based access control protects all data

The project is intentionally built without heavy libraries or abstractions — it uses standard MERN concepts to remain easy to understand, maintain, and explain.

---

## Project Principle

RiskFlow is being developed **incrementally and phase by phase**.

Each phase is fully implemented and tested before the next phase begins.

The project prioritizes:

- **Simple code** — no unnecessary libraries or abstractions
- **Explainable architecture** — every design decision can be explained in an interview
- **Practical enterprise workflow** — real-world patterns like RBAC, JWT, and status workflows
- **Beginner-friendly implementation** — JavaScript only, plain CSS, standard React patterns
- **Meaningful AI/ML usage** — AI and ML will be added to solve real problems, not just for appearance

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v7, Plain CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JSON Web Token (JWT), bcryptjs |
| HTTP Client | Browser Fetch API |
| ML Service | Python 3, Flask, scikit-learn, pandas, joblib |

No Axios. No Redux. No TypeScript. No Tailwind.

---

## Project Structure

```
RiskNexus/
│
├── client/                           # React frontend
│   └── src/
│       ├── App.js                    # Routes, PrivateRoute, ManagerRoute
│       └── pages/
│           ├── HomePage.js           # Public landing page
│           ├── RegisterPage.js       # User registration (always creates employee)
│           ├── LoginPage.js          # User login
│           ├── DashboardPage.js      # Employee dashboard (redirects manager)
│           ├── RisksPage.js          # Employee: My Reported + Assigned To Me
│           ├── NewRiskPage.js        # Create new risk form (incl. ML fields)
│           ├── RiskDetailsPage.js    # View a single risk + ML assessment (manager)
│           ├── EditRiskPage.js       # Edit an existing risk (owner only)
│           ├── ManagerDashboardPage.js  # Manager overview dashboard
│           └── ManagerRisksPage.js   # Manager: full risk table with assign/status
│
├── server/                           # Express backend
│   ├── server.js                     # Entry point
│   ├── config/
│   │   └── db.js                     # MongoDB connection
│   ├── middleware/
│   │   └── auth.js                   # JWT middleware (protect + requireManager)
│   ├── models/
│   │   ├── User.js                   # User schema (name, email, password, role)
│   │   └── Risk.js                   # Risk schema (all fields incl. ML feature fields)
│   └── routes/
│       ├── auth.js                   # /api/auth  — register, login, me
│       ├── risks.js                  # /api/risks — CRUD + assign + status + summary + ML
│       ├── users.js                  # /api/users — manager-only employee list
│       └── health.js                 # /api/health — server health check
│
└── ml/                               # Python ML layer
    ├── data/
    │   └── riskflow_ml_dataset_cleaned.csv  # Cleaned synthetic dataset
    ├── results/
    │   ├── model_report.txt                 # Evaluation metrics report
    │   ├── feature_importance.png            # Feature importance chart
    │   ├── decision_tree_confusion_matrix.png
    │   └── random_forest_confusion_matrix.png
    ├── train_model.py                # Training and evaluation pipeline
    ├── predict.py                    # Flask prediction service (port 5001)
    ├── risk_priority_model.pkl       # Trained DecisionTreeClassifier pipeline
    └── requirements.txt              # Python dependencies
```

---

## Features

### ✅ Phase 1 — MERN Setup
- React frontend with Create React App
- Express backend with CORS and JSON middleware
- MongoDB Atlas connection via Mongoose
- Health check endpoint: `GET /api/health`

### ✅ Phase 2 — User Authentication
- User registration with bcrypt password hashing (10 salt rounds)
- JWT-based login returning a 7-day token
- Protected `GET /api/auth/me` route
- Frontend route protection via `PrivateRoute`
- Token stored in `localStorage`
- **Security:** Public registration always creates an `employee` account — the backend ignores any `role` value sent by the frontend. Manager privileges are assigned manually in the database.

### ✅ Phase 3 — Risk CRUD
- Employees can Create, Read, Update, and Delete their own risks
- Ownership enforcement — backend checks `createdBy === req.user.id` on all write operations
- Invalid MongoDB ID handling (returns 400 instead of crashing)
- `DELETE` with `window.confirm()` confirmation dialog

### ✅ Phase 4 — Risk Scoring
- **Score** = `Likelihood × Impact` (calculated on the backend, never the frontend)
- **Level** determined from the score:

  | Score | Level |
  |---|---|
  | 1 – 5 | 🟢 Low |
  | 6 – 11 | 🟡 Medium |
  | 12 – 19 | 🟠 High |
  | 20 – 25 | 🔴 Critical |

- Frontend **cannot override** score or level — backend always recalculates
- Score and level recalculated on every edit — status changes do not affect score

### ✅ Phase 5 — Employee / Manager Workflow
- Full role-based access control (RBAC) via `protect` + `requireManager` middleware
- Manager-only endpoints return `403 Forbidden` when accessed by employees
- Risk status workflow: **Open → Under Review → In Progress → Resolved**
- Manager can assign a risk to any employee (sets status to `Under Review` automatically)
- Manager can update risk status to any allowed value
- Employees see two sections: **My Reported Risks** (edit/delete) + **Risks Assigned To Me** (view only)
- `GET /api/users/employees` — manager-only list of employees for the assign dropdown

### ✅ Phase 6 — Manager Dashboard
- Manager-only page at `/manager/dashboard`
- Summary statistics fetched from `GET /api/risks/summary` (backend aggregation using `countDocuments`)
- Displays: Total Risks, Open, Under Review, In Progress, Resolved
- Displays: Critical, High, Medium, Low risk counts with CSS-only proportional bars
- Recent Risks table showing the 5 most recently reported risks
- All counts are calculated on the backend — no counting logic in React

### ✅ Landing Page & Navigation
- Professional landing page with navbar, hero section, and features overview
- Role-based navbar: employees see **My Risks / Report Risk**; managers see **Manage Risks**
- Login redirects managers to `/manager/dashboard`, employees to the employee dashboard
- Logout redirects to the landing page

### ✅ Phase 7A — ML Dataset Preparation
- Created a structured **synthetic** risk dataset for initial ML experimentation
- The dataset contains risk-related features: `category`, `likelihood`, `impact`, `affectedUsers`, `financialImpact`, `regulatoryImpact`, `detectionDifficulty`, `previousIncidents`
- **Target column:** `escalated` (binary classification — 1 = Escalated, 0 = Not Escalated)
- Dataset was cleaned and normalized into `riskflow_ml_dataset_cleaned.csv`
- **Important:** This is an initial synthetic dataset created for model development. It is not production data. As RiskFlow is used in production, real risk records will accumulate and can replace the synthetic data in future retraining.

### ✅ Phase 7B — ML Model Training & Evaluation
- Trained a **DecisionTreeClassifier** using a scikit-learn Pipeline with `OneHotEncoder` for the `category` feature
- The selected model is saved as `ml/risk_priority_model.pkl`
- Train/test split: 80/20 with stratification and `class_weight="balanced"` to handle class imbalance
- **Feature design decisions:**
  - `score` and `level` were **intentionally excluded** as ML features because they are deterministically derived from `likelihood × impact` — including them would make the model learn a trivial relationship instead of discovering independent patterns
  - `status` was **excluded** because it would cause **data leakage** — the status of a risk (e.g., Resolved) is only known after the escalation decision has already been made
  - `recordId`, `title`, and `description` were excluded as they are identifiers/free-text, not structured ML features
- **Limitations:** The current model is trained on a small synthetic dataset (~150 records). Prediction accuracy will improve when retrained on real production data with more records and natural distributions.

### ✅ Phase 7C — ML Integration into RiskFlow
- Created a **Python Flask prediction service** (`ml/predict.py`) running on port **5001**
- The Flask service loads the trained `risk_priority_model.pkl` pipeline once at startup and exposes `POST /predict`
- The **Node.js/Express backend** communicates with the Python ML service — React never calls Python directly
- Added a **manager-only ML prediction endpoint**: `GET /api/risks/:id/ml-prediction`
  - Protected by `protect` middleware (JWT validation — returns `401` if unauthenticated)
  - Protected by `requireManager` middleware (role check — returns `403` if employee)
- The **ML Risk Assessment** section on the Risk Details page is **visible only to managers**
  - Employees do not see the ML section in the UI
  - Even if an employee directly calls the API, the backend returns `403 Access denied. Managers only.`
- The ML assessment requires an **explicit button click** ("Generate ML Assessment") — it does not run automatically on page load
- The existing **`Likelihood × Impact` rule-based score remains completely unchanged** — ML prediction is an additional managerial signal and does **NOT** replace the rule-based risk score
- **Graceful failure:** If the Python ML service is unavailable, the application continues to function normally. Managers see "ML prediction service is currently unavailable" instead of a crash
- Old risks created before Phase 7C that lack the new ML fields will show "ML assessment unavailable for this risk. Please edit this risk and provide all required ML information."
- The **DecisionTreeClassifier model was not retrained** during Phase 7C — the same `.pkl` artifact from Phase 7B is used
- Five new optional fields were added to the Risk schema: `affectedUsers`, `financialImpact`, `regulatoryImpact`, `detectionDifficulty`, `previousIncidents`

---

## Role-Based Workflow

```
Employee                          Manager
────────                          ───────
Register (always employee)
Login → Employee Dashboard        Login → Manager Dashboard
Report Risk                       View ALL Risks
                                  Assign Risk → Under Review
View own risks                    Change Status → In Progress
View risks assigned to me         Change Status → Resolved
Edit / Delete own risks
View details (incl. assignee)
```

### Risk Status Lifecycle

```
Open  →  Under Review  →  In Progress  →  Resolved
```

Status is controlled exclusively by managers via `PUT /api/risks/:id/status`. Employees cannot change status.

---

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- Python 3.10 or higher
- A MongoDB Atlas account and cluster
- Git

### 1. Clone the repository

```bash
git clone https://github.com/harshitkr13/RiskNexus.git
cd RiskNexus
```

### 2. Set up the backend

```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, and ML_SERVICE_URL
npm run dev
```

The server runs on **http://localhost:5000**

### 3. Set up the frontend

```bash
cd client
npm install
npm start
```

The React app runs on **http://localhost:3000**

### 4. Set up the ML service

```bash
cd ml
pip install -r requirements.txt
python predict.py
```

The Flask ML service runs on **http://localhost:5001**

> The ML service is optional — the MERN application works without it. Managers will see a "service unavailable" message for ML predictions if it is not running.

### 5. Create a manager account (for testing)

Since public registration always creates an employee account:

1. Register a new account at `/register`
2. Go to **MongoDB Atlas → Browse Collections → users**
3. Find the user document and change `"role": "employee"` to `"role": "manager"`
4. Click Update
5. **Log out and log back in** — the new JWT will carry the `manager` role

---

## Environment Variables

Create `server/.env` with:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/riskflow?retryWrites=true&w=majority
JWT_SECRET=your_strong_random_secret_key_here
ML_SERVICE_URL=http://localhost:5001
GEMINI_API_KEY=your_google_gemini_api_key_here
```

| Variable | Description |
|---|---|
| `PORT` | Port the Express server listens on (default: 5000) |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens |
| `ML_SERVICE_URL` | URL of the Python Flask ML prediction service (default: `http://localhost:5001`) |
| `GEMINI_API_KEY` | Google Gemini API Key for Generative AI risk summaries and mitigations |

> ⚠️ Never commit your `.env` file. It is already in `.gitignore`.

---

## API Reference

### Authentication — `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | ❌ | Register a new user (always creates employee) |
| `POST` | `/api/auth/login` | ❌ | Login and receive a JWT |
| `GET` | `/api/auth/me` | ✅ | Get the logged-in user's profile |

### Risks — `/api/risks`

All risk routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Role | Description |
|---|---|---|---|
| `GET` | `/api/risks/summary` | Manager | Aggregate counts by status and level |
| `GET` | `/api/risks` | Any | Manager: all risks. Employee: own + assigned |
| `POST` | `/api/risks` | Any | Create a new risk (incl. ML feature fields) |
| `GET` | `/api/risks/:id` | Any | View a risk (manager: any; employee: own/assigned) |
| `PUT` | `/api/risks/:id` | Employee (owner) | Edit risk fields including ML feature fields |
| `PUT` | `/api/risks/:id/assign` | Manager | Assign risk to employee (sets status → Under Review) |
| `PUT` | `/api/risks/:id/status` | Manager | Update risk status |
| `GET` | `/api/risks/:id/ml-prediction` | Manager | Get ML escalation prediction from Python service |
| `POST` | `/api/risks/:id/ai-assessment` | Manager | Generate Generative AI risk summary and mitigation actions |
| `DELETE` | `/api/risks/:id` | Owner or Manager | Delete a risk |

### Users — `/api/users`

| Method | Endpoint | Role | Description |
|---|---|---|---|
| `GET` | `/api/users/employees` | Manager | List all employees (name + email only, no passwords) |

---

## Risk Scoring Logic

```
Score = Likelihood × Impact

Score range: 1 (1×1) to 25 (5×5)
```

This is a **deterministic, rule-based scoring system**. It is transparent, instant, and requires no historical data.

```javascript
// server/routes/risks.js
const calculateRiskScore = (likelihood, impact) => {
  const score = likelihood * impact;

  let level;
  if (score >= 20)      level = 'Critical';
  else if (score >= 12) level = 'High';
  else if (score >= 6)  level = 'Medium';
  else                  level = 'Low';

  return { score, level };
};
```

**This rule-based system will NOT be replaced by ML.** In future phases, ML will provide a separate *predictive* layer (e.g., escalation probability) alongside the existing deterministic score. Both will coexist with different purposes.

---

## Development Phases

| Phase | Status | Description |
|---|---|---|
| Phase 1 | ✅ Complete | MERN project setup, MongoDB connection, health check |
| Phase 2 | ✅ Complete | JWT authentication, bcrypt hashing, role-based registration |
| Phase 3 | ✅ Complete | Risk CRUD with ownership enforcement |
| Phase 4 | ✅ Complete | Deterministic risk scoring (Likelihood × Impact) |
| Phase 5 | ✅ Complete | Employee/Manager workflow, RBAC, assignment, status lifecycle |
| Phase 6 | ✅ Complete | Manager dashboard with summary stats and recent risks |
| Phase 7A | ✅ Complete | ML dataset preparation (synthetic risk dataset, cleaning, feature selection) |
| Phase 7B | ✅ Complete | ML model training and evaluation (DecisionTreeClassifier selected) |
| Phase 7C | ✅ Complete | ML integration (Flask service, manager-only endpoint, frontend) |
| Phase 8 | ✅ Complete | Generative AI Risk Summaries & Mitigation Suggestions |
| Phase 9 | 🔜 Planned | Integration, UX polish, search and filtering |
| Phase 10 | 🔜 Planned | Testing, security hardening, and deployment |

---

## Implemented AI / ML Layer

### Phase 7 — ML Risk Prediction (COMPLETE)

The ML layer provides a **separate predictive assessment** for managers alongside the existing rule-based score.

**Important:** ML does NOT replace `Likelihood × Impact`. The two systems serve different purposes:

| Layer | Purpose | Example |
|---|---|---|
| Rule-based score | Transparent, instant, deterministic | Score: 20 → Level: Critical |
| ML prediction | Predictive, data-driven | Predicted Priority: High, Escalation Probability: 87% |

#### Data Strategy

| Stage | Status | Description |
|---|---|---|
| Stage 1 | ✅ Done | Generated a structured **synthetic** risk dataset (~150 records) |
| Stage 2 | ✅ Done | Cleaned dataset: normalized categories, selected ML features, exported CSV |
| Stage 3 | ✅ Done | Trained and evaluated DecisionTreeClassifier; saved as `risk_priority_model.pkl` |
| Stage 4 | 🔜 Future | As RiskFlow is used in production, real risk records accumulate in MongoDB |
| Stage 5 | 🔜 Future | Real application data becomes the primary source for future model retraining |

> The current dataset is explicitly **SYNTHETIC DATA** — it is not real-world organizational data. Model accuracy will improve when retrained on real production data.

#### ML Stack

- **Python 3** — model training, evaluation, and prediction service
- **Flask** — lightweight HTTP server for the prediction endpoint
- **pandas** — data loading and preprocessing
- **scikit-learn** — model training (DecisionTreeClassifier pipeline with OneHotEncoder)
- **joblib** — model serialization/deserialization

The **DecisionTreeClassifier** was selected based on comparative evaluation against Random Forest. Simple, interpretable models were preferred.

ML predictions are **visible to managers only**. Employees cannot see ML output.

---

### Phase 8 — Generative AI Risk Summaries & Mitigation Suggestions (COMPLETE)

Generative AI provides human-readable risk summaries, potential impact evaluations, and recommended mitigation actions for managers.

- **Endpoint**: `POST /api/risks/:id/ai-assessment` (Protected: `protect` + `requireManager` middleware)
- **Model / Provider**: Google Gemini (`gemini-flash-latest` via `@google/generative-ai` SDK)
- **API Credentials**: Stored server-side in `server/.env` as `GEMINI_API_KEY` (never exposed to client/browser)
- **Advisory Layer**: AI output is strictly advisory and does **NOT** modify MongoDB risk data, rule-based scoring, or status.
- **Manager-Only UI**: Rendered on demand via button click in `RiskDetailsPage.js` exclusively for manager accounts.

---

### Overall Architecture

```
RiskFlow
│
├── MERN Application (Phases 1–6) ✅
│
├── Rule-Based Risk Scoring ✅
│      └── Likelihood × Impact → Score → Level
│           Transparent, deterministic, always present
│
├── ML Layer (Phase 7) ✅
│      └── DecisionTreeClassifier → Escalation Probability
│           Python Flask service on port 5001
│           Manager-only, on-demand via button click
│           Production WSGI server commands:
│             Windows: waitress-serve --host=0.0.0.0 --port=5001 predict:app
│             Linux:   gunicorn --bind 0.0.0.0:5001 predict:app
│
└── Generative AI Layer (Phase 8) ✅
       ├── Human-readable Risk Summary
       ├── Potential Impact Evaluation
       └── 3–5 Recommended Mitigation Actions
```

The three layers have distinct and complementary purposes:

- **Rule-based:** Transparent scoring that any stakeholder can verify instantly
- **ML:** Predictive assessment derived from patterns in historical risk data
- **Generative AI:** Plain-language explanation and actionable recommendations for decision-makers

---

## License

This project is built for learning and portfolio purposes.

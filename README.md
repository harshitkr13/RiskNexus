# RiskFlow — Enterprise Risk Management System

A full-stack MERN application where employees report organizational risks and managers review, assign, track, and resolve them through a structured workflow — with an AI/ML layer planned for future phases.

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

No Axios. No Redux. No TypeScript. No Tailwind. No AI/ML yet (planned for Phase 7+).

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
│           ├── NewRiskPage.js        # Create new risk form
│           ├── RiskDetailsPage.js    # View a single risk (any role)
│           ├── EditRiskPage.js       # Edit an existing risk (owner only)
│           ├── ManagerDashboardPage.js  # Manager overview dashboard
│           └── ManagerRisksPage.js   # Manager: full risk table with assign/status
│
└── server/                           # Express backend
    ├── server.js                     # Entry point
    ├── config/
    │   └── db.js                     # MongoDB connection
    ├── middleware/
    │   └── auth.js                   # JWT middleware (protect + requireManager)
    ├── models/
    │   ├── User.js                   # User schema (name, email, password, role)
    │   └── Risk.js                   # Risk schema (all fields incl. score, level, assignedTo)
    └── routes/
        ├── auth.js                   # /api/auth  — register, login, me
        ├── risks.js                  # /api/risks — CRUD + assign + status + summary
        ├── users.js                  # /api/users — manager-only employee list
        └── health.js                 # /api/health — server health check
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
- No AI or ML in the current implementation

### ✅ Landing Page & Navigation
- Professional landing page with navbar, hero section, and features overview
- Role-based navbar: employees see **My Risks / Report Risk**; managers see **Manage Risks**
- Login redirects managers to `/manager/dashboard`, employees to the employee dashboard
- Logout redirects to the landing page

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
# Edit .env with your MongoDB URI and JWT secret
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

### 4. Create a manager account (for testing)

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
```

| Variable | Description |
|---|---|
| `PORT` | Port the Express server listens on (default: 5000) |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens |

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
| `POST` | `/api/risks` | Any | Create a new risk |
| `GET` | `/api/risks/:id` | Any | View a risk (manager: any; employee: own/assigned) |
| `PUT` | `/api/risks/:id` | Employee (owner) | Edit title, description, category, likelihood, impact |
| `PUT` | `/api/risks/:id/assign` | Manager | Assign risk to employee (sets status → Under Review) |
| `PUT` | `/api/risks/:id/status` | Manager | Update risk status |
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
| Phase 7 | 🔜 Planned | ML Risk Prediction (predictive priority / escalation probability) |
| Phase 8 | 🔜 Planned | Generative AI (risk summaries and mitigation suggestions) |
| Phase 9 | 🔜 Planned | Integration, UX polish, search and filtering |
| Phase 10 | 🔜 Planned | Testing, security hardening, and deployment |

---

## Future AI / ML Roadmap

> The following features are **planned** and have **not been implemented yet**.

### Phase 7 — ML Risk Prediction

The ML layer will provide a **separate predictive assessment** for managers alongside the existing rule-based score.

**Important:** ML will NOT replace `Likelihood × Impact`. The two systems serve different purposes:

| Layer | Purpose | Example |
|---|---|---|
| Rule-based score | Transparent, instant, deterministic | Score: 20 → Level: Critical |
| ML prediction | Predictive, data-driven | Predicted Priority: High, Escalation Probability: 87% |

#### Data Strategy

| Stage | Description |
|---|---|
| Stage 1 | Generate a structured **synthetic** historical risk dataset (~100–200 records) programmatically |
| Stage 2 | Seed the synthetic data into MongoDB via a script |
| Stage 3 | Train and evaluate an ML model using the synthetic dataset |
| Stage 4 | As RiskFlow is used in production, real risk records accumulate in MongoDB |
| Stage 5 | Real application data becomes the primary source for future model retraining |

> The initial dataset is explicitly **SYNTHETIC DATA** — it is not real-world organizational data.

#### Planned ML Stack

- **Python** — model training and evaluation
- **pandas** — data loading and preprocessing
- **scikit-learn** — model training and evaluation

The exact model will be selected during Phase 7 based on the dataset and evaluation results. Simple, interpretable models (e.g., Decision Tree, Random Forest) are preferred.

ML predictions will initially be **visible to managers only**. Employees will not see ML output.

---

### Phase 8 — Generative AI

Generative AI will produce human-readable risk summaries and recommended mitigation actions for managers.

**Example output:**

> **Risk Summary:** Unauthorized database access may expose sensitive organizational information, leading to data breaches and compliance violations.
>
> **Suggested Actions:**
> - Review and restrict user access permissions
> - Enable database audit logging
> - Conduct periodic access reviews
> - Implement least-privilege access control

AI will NOT replace the rule-based score or the ML predictions. The three layers are additive.

AI output will initially be **visible to managers only**.

---

### Overall Planned Architecture

```
RiskFlow
│
├── MERN Application (Phases 1–6) ✅
│
├── Rule-Based Risk Scoring ✅
│      └── Likelihood × Impact → Score → Level
│           Transparent, deterministic, always present
│
├── ML Layer (Phase 7 — PLANNED)
│      └── Predictive Risk Priority / Escalation Probability
│           Trained on historical risk data
│
└── Generative AI Layer (Phase 8 — PLANNED)
       ├── Human-readable Risk Summary
       └── Suggested Mitigation Actions
```

The three layers have distinct and complementary purposes:

- **Rule-based:** Transparent scoring that any stakeholder can verify instantly
- **ML:** Predictive assessment derived from patterns in historical risk data
- **Generative AI:** Plain-language explanation and actionable recommendations for decision-makers

---

## License

This project is built for learning and portfolio purposes.

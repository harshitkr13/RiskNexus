# RiskFlow — Enterprise Risk Management System

A full-stack MERN application that allows employees to report, track, and manage organizational risks with automatic severity scoring.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Features](#features)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Risk Scoring Logic](#risk-scoring-logic)
- [Development Phases](#development-phases)
- [Screenshots](#screenshots)

---

## Overview

Organizations face risks across data security, finance, operations, and compliance. RiskFlow provides a centralized platform where:

- **Employees** report risks with a title, description, category, likelihood, and impact
- The **backend automatically calculates** a risk score and severity level
- Users can **view, edit, and delete** their own risks
- A **secure JWT-based authentication** system protects all data

The project is intentionally built without heavy libraries or abstractions — it uses standard MERN concepts to remain easy to understand and explain.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v7, Plain CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JSON Web Token (JWT), bcryptjs |
| HTTP Client | Browser Fetch API |

No Axios. No Redux. No TypeScript. No Tailwind.

---

## Project Structure

```
RiskNexus/
│
├── client/                        # React frontend
│   └── src/
│       ├── App.js                 # Routes and PrivateRoute
│       └── pages/
│           ├── HomePage.js        # Landing page
│           ├── RegisterPage.js    # User registration
│           ├── LoginPage.js       # User login
│           ├── DashboardPage.js   # Protected dashboard
│           ├── RisksPage.js       # List all user's risks
│           ├── NewRiskPage.js     # Create new risk form
│           ├── RiskDetailsPage.js # View a single risk
│           └── EditRiskPage.js    # Edit an existing risk
│
└── server/                        # Express backend
    ├── server.js                  # Entry point
    ├── config/
    │   └── db.js                  # MongoDB connection
    ├── middleware/
    │   └── auth.js                # JWT verification middleware
    ├── models/
    │   ├── User.js                # User schema
    │   └── Risk.js                # Risk schema
    └── routes/
        ├── auth.js                # /api/auth endpoints
        ├── risks.js               # /api/risks endpoints
        └── health.js              # /api/health endpoint
```

---

## Features

### ✅ Phase 1 — MERN Setup
- React frontend with Create React App
- Express backend with CORS and JSON middleware
- MongoDB Atlas connection via Mongoose
- Health check endpoint: `GET /api/health`

### ✅ Phase 2 — Authentication
- User registration with bcrypt password hashing
- JWT-based login returning a 7-day token
- Protected `GET /api/auth/me` route
- Frontend route protection via `PrivateRoute`
- Token stored in `localStorage`

### ✅ Phase 3 — Risk CRUD
- Create, Read, Update, Delete risks
- Ownership enforcement — users can only access their own risks
- Invalid MongoDB ID handling (returns 400 instead of crashing)
- `DELETE` with `window.confirm()` dialog

### ✅ Phase 4 — Risk Scoring
- **Score** = `Likelihood × Impact` (calculated on the backend)
- **Level** determined from the score:

  | Score | Level |
  |---|---|
  | 1 – 5 | 🟢 Low |
  | 6 – 11 | 🟡 Medium |
  | 12 – 19 | 🟠 High |
  | 20 – 25 | 🔴 Critical |

- Frontend **cannot override** score or level — the backend always recalculates
- Score and level recalculated on every edit

### ✅ Landing Page & Navigation
- Professional landing page with navbar, hero, and features section
- App navbar on all protected pages (Dashboard / My Risks / Report Risk / Logout)
- Smart root route: `/` → landing page (or `/dashboard` if already logged in)
- Logout redirects to landing page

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
```

Create a `.env` file inside `server/` (see [Environment Variables](#environment-variables)):

```bash
cp .env.example .env
# then edit .env with your MongoDB URI and JWT secret
```

Start the backend:

```bash
npm run dev        # development (nodemon)
# or
npm start          # production
```

The server runs on **http://localhost:5000**

### 3. Set up the frontend

Open a new terminal:

```bash
cd client
npm install
npm start
```

The React app runs on **http://localhost:3000**

---

## Environment Variables

Create `server/.env` with the following:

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

> ⚠️ Never commit your `.env` file. It is already listed in `.gitignore`.

---

## API Reference

### Authentication — `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | ❌ | Register a new user |
| `POST` | `/api/auth/login` | ❌ | Login and receive a JWT |
| `GET` | `/api/auth/me` | ✅ | Get the logged-in user's profile |

#### POST /api/auth/register

```json
// Request body
{
  "name": "Harshit Kumar",
  "email": "harshit@example.com",
  "password": "password123",
  "role": "employee"
}

// Response 201
{
  "message": "User registered successfully"
}
```

#### POST /api/auth/login

```json
// Request body
{
  "email": "harshit@example.com",
  "password": "password123"
}

// Response 200
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { "id": "...", "name": "Harshit Kumar", "email": "...", "role": "employee" }
}
```

---

### Risks — `/api/risks`

All risk routes require:
```
Authorization: Bearer <token>
```

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/risks` | Get all risks created by the logged-in user |
| `POST` | `/api/risks` | Create a new risk |
| `GET` | `/api/risks/:id` | Get a single risk (must be owner) |
| `PUT` | `/api/risks/:id` | Update a risk (must be owner) |
| `DELETE` | `/api/risks/:id` | Delete a risk (must be owner) |

#### POST /api/risks

```json
// Request body
{
  "title": "Unauthorized Database Access",
  "description": "Employees can access restricted database records.",
  "category": "Data Security",
  "likelihood": 4,
  "impact": 5
}

// Response 201 — backend calculates score and level automatically
{
  "_id": "...",
  "title": "Unauthorized Database Access",
  "category": "Data Security",
  "likelihood": 4,
  "impact": 5,
  "score": 20,
  "level": "Critical",
  "status": "Open",
  "createdBy": "USER_ID",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

---

## Risk Scoring Logic

```
Score = Likelihood × Impact

Score range: 1 (1×1) to 25 (5×5)
```

The score and level are **always calculated on the backend** in `server/routes/risks.js`:

```javascript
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

Even if a client sends `score` or `level` in the request body, the backend ignores them and recalculates from `likelihood × impact`.

---

## Development Phases

| Phase | Status | Description |
|---|---|---|
| Phase 1 | ✅ Complete | MERN project setup, MongoDB connection, health check |
| Phase 2 | ✅ Complete | JWT authentication, bcrypt hashing, protected routes |
| Phase 3 | ✅ Complete | Risk CRUD with ownership checks |
| Phase 4 | ✅ Complete | Automatic risk scoring and severity level |
| Phase 5 | 🔜 Planned | Manager view — see all risks across all users |
| Phase 6 | 🔜 Planned | Risk status management (Open → In Progress → Resolved) |
| Phase 7 | 🔜 Planned | Dashboard analytics and statistics |
| Phase 8 | 🔜 Planned | Search and filtering |

---

## License

This project is built for learning and portfolio purposes.

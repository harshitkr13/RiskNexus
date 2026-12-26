# RiskNexus — Full-Stack Risk Management Platform with ML & Generative AI

RiskNexus (RiskFlow) is a full-stack risk management platform built with React, Node.js/Express, MongoDB Atlas, a Python Flask Machine Learning microservice, and Google Gemini Generative AI. It enables organizations to report, evaluate, assign, track, and mitigate operational risks through transparent rule-based scoring, data-driven ML predictions, and AI-generated mitigation strategies.

---

## Live Production Deployment

RiskNexus is fully deployed on **Render Free Tier** using a multi-service cloud architecture:

| Service | Component | Platform | Production URL |
|---|---|---|---|
| **Frontend** | React 18 SPA | Render Static Site | [https://risknexus-frontend.onrender.com](https://risknexus-frontend.onrender.com) |
| **Backend API** | Node.js / Express | Render Web Service | [https://risknexus-backend.onrender.com](https://risknexus-backend.onrender.com) |
| **ML Microservice** | Python / Flask | Render Web Service | [https://risknexus-ml.onrender.com](https://risknexus-ml.onrender.com) |
| **Database** | MongoDB Atlas | Managed Cloud Cluster | Managed Database |
| **Generative AI** | Google Gemini API | Cloud Generative AI | `gemini-flash-latest` |

---

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React Frontend                       │
│        (Render Static Site: risknexus-frontend)         │
└────────────────────────────┬────────────────────────────┘
                             │
                             │ REST API / JSON / JWT Header
                             ▼
┌─────────────────────────────────────────────────────────┐
│                 Node.js Express Backend                 │
│        (Render Web Service: risknexus-backend)          │
└───────┬────────────────────┬────────────────────┬───────┘
        │                    │                    │
        │ Mongoose (SRV)     │ REST API (HTTP)    │ Google AI SDK (HTTPS)
        ▼                    ▼                    ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│ MongoDB Atlas │    │   Python ML   │    │ Google Gemini │
│ Cloud Database│    │ Microservice  │    │   API Model   │
│               │    │(risknexus-ml) │    │               │
└───────────────┘    └───────────────┘    └───────────────┘
```

### Microservice Responsibilities
- **React Frontend**: Static single-page app providing responsive dashboards, risk forms, search/filtering, and role-based workflows.
- **Node.js/Express Backend**: Core business logic, authentication, JWT verification, RBAC middleware, rule-based risk scoring, and database persistence.
- **Python ML Microservice**: Isolated microservice running Flask & scikit-learn to provide predictive escalation probability based on trained decision trees.
- **Google Gemini API**: Server-side Generative AI integration generating plain-language executive summaries, impact assessments, and actionable mitigations.

---

## Technology Stack

### Frontend
- **Framework**: React 18 (`react-scripts` v5)
- **Routing**: React Router v7 (`react-router-dom`)
- **Styling**: Plain Vanilla CSS (HSL colors, glassmorphism, responsive grid & flexbox layouts)
- **HTTP Client**: Native Browser `fetch` API

### Backend API
- **Runtime**: Node.js v20.19+ (tested on 22.22.2)
- **Framework**: Express.js v4
- **Database ORM**: Mongoose v9
- **Security**: Helmet v8 (HTTP Security Headers), CORS (Origin-restricted)
- **Authentication**: JSON Web Token (`jsonwebtoken` v9), Password Hashing (`bcryptjs` v3)
- **Generative AI SDK**: `@google/generative-ai` v0.24

### Machine Learning Microservice
- **Language**: Python 3.9+
- **Web Framework**: Flask v3
- **WSGI Production Server**: `gunicorn` (Linux) / `waitress` (Windows)
- **ML Pipeline**: `scikit-learn` (`DecisionTreeClassifier` with `OneHotEncoder`), `pandas`, `joblib`

---

## Core Features & Workflow

### 1. Role-Based Access Control (RBAC)
- **Employee Accounts**: Created via public registration. Can report risks, edit/delete their own risks, and view risks assigned to them.
- **Manager Accounts**: Elevated role assigned in database. Access to Manager Dashboard, organizational risk health metrics, risk assignment, status management, ML predictions, and Gemini AI assessments.
- **Backend Protection**: Enforced server-side via `protect` (JWT validation) and `requireManager` middleware.

### 2. Tri-Layer Risk Assessment

| Assessment Layer | Technology | Purpose | Output Example |
|---|---|---|---|
| **1. Rule-Based Score** | Node.js Engine | Deterministic, transparent evaluation (`Likelihood × Impact`) | Score: 20 → Level: **Critical** |
| **2. ML Prediction** | Python DecisionTree | Predictive escalation assessment based on historical patterns | Priority: **High Priority** (100% Escalation Probability) |
| **3. Generative AI** | Google Gemini API | Plain-language executive summary & mitigation recommendations | 4 Actionable Mitigation Steps |

### 3. Manager Risk Dashboard & Analytics
- **Summary Statistics**: Total Risks, Open, Under Review, In Progress, Resolved.
- **Severity Distribution**: Visual visual bar indicators for Critical, High, Medium, Low severities.
- **High-Priority Section**: Top 5 Critical and High risks requiring urgent attention.
- **Category Analytics**: Quantitative risk distribution across 7 organizational categories.
- **Client-Side Filtering**: Live search by title, category, status, and severity level with instant clear filters and counter.

---

## Environment Variables Configuration

To run RiskNexus locally or in production, configure environment variables as shown below. **Never commit actual secret credentials into version control.**

### Backend (`server/.env`)
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/risknexus?retryWrites=true&w=majority
JWT_SECRET=<random-secret-at-least-32-bytes-in-production>
GEMINI_API_KEY=<your-google-gemini-api-key>
ML_SERVICE_URL=https://risknexus-ml.onrender.com
CLIENT_ORIGIN=https://risknexus-frontend.onrender.com
```

### Frontend (`client/.env`)
```env
REACT_APP_API_URL=https://risknexus-backend.onrender.com
```

### ML Service (`ml/` Environment / Runtime)
```env
PORT=5001
```

---

## Local Development Setup

### Prerequisites
- Node.js v20.19+ (tested on 22.22.2)
- Python 3.9+
- MongoDB Atlas Cloud Cluster account

### 1. Clone the Repository
```bash
git clone https://github.com/harshitkr13/RiskNexus.git
cd RiskNexus
```

### 2. Start the Express Backend
```bash
cd server
npm install
# Create .env file based on Environment Variables section
npm run dev
```
*Backend runs on `http://localhost:5000`*

### 3. Start the Python ML Service
```bash
cd ml
pip install -r requirements.txt
python predict.py
```
*ML microservice runs on `http://localhost:5001`*

### 4. Start the React Frontend
```bash
cd client
npm install
npm start
```
*Frontend runs on `http://localhost:3000`*

---

## Render Cloud Deployment (`render.yaml` Blueprint)

The repository includes a `render.yaml` Blueprint that provisions all three cloud services automatically:

```yaml
services:
  - type: web
    name: risknexus-ml
    env: python
    plan: free
    rootDir: ml
    buildCommand: pip install -r requirements.txt
    startCommand: gunicorn --bind 0.0.0.0:$PORT predict:app

  - type: web
    name: risknexus-backend
    env: node
    plan: free
    rootDir: server
    buildCommand: npm install
    startCommand: npm start
    envVars:
      - key: ML_SERVICE_URL
        value: https://risknexus-ml.onrender.com
      - key: MONGO_URI
        sync: false
      - key: JWT_SECRET
        sync: false
      - key: GEMINI_API_KEY
        sync: false

  - type: web
    name: risknexus-frontend
    runtime: static
    rootDir: client
    buildCommand: npm install && npm run build
    staticPublishPath: build
    routes:
      - type: rewrite
        source: /*
        destination: /index.html
    envVars:
      - key: REACT_APP_API_URL
        value: https://risknexus-backend.onrender.com
```

### Deploying via Render Dashboard
1. Log into [Render Dashboard](https://dashboard.render.com).
2. Click **New +** → **Blueprint** and select `harshitkr13/RiskNexus`.
3. When prompted by Render, enter the secret environment variables (`MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`).
4. Click **Apply**.

---

## Verified Production Functional Test

The production deployment was verified by creating and evaluating a deployment test risk:

- **Risk Title**: `Production API Security Risk`
- **Category**: `Data Security`
- **Likelihood / Impact**: `4 / 5` (Affected Users: 5, Financial Impact: 4, Regulatory Impact: 4, Detection Difficulty: 4, Previous Incidents: 1)
- **Rule-Based Result**: Score `20` → Severity **Critical**
- **ML Microservice Output**: `High Priority` (100% Escalation Probability)
- **Generative AI Assessment Output**: Executive summary, impact evaluation, and 4 actionable mitigation steps.

---

## Free-Tier Operational Considerations

- **Free Tier Cold Starts**: Render web services spin down after 15 minutes of inactivity. The initial request following a period of inactivity may experience a **30–50 second cold start delay** while Render provisions the container. This is a standard cloud hosting limitation and not an application defect.
- **MongoDB Atlas Access**: MongoDB Atlas Network Access is configured to allow connections from Render's cloud infrastructure (`0.0.0.0/0`).

---

## License

This project was built for educational, portfolio, and technical demonstration purposes.

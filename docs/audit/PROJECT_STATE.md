# Project state

- Repository is RiskNexus. Branch is `improvement/phase-01-audit`, based on `950e9c3`. Existing untracked report, interview guide and PDF generation files were preserved.
- React 18 with CRA and React Router, Express 4 with Mongoose and MongoDB, Flask with a serialized scikit-learn model, optional Gemini advisory. Render blueprint declares the three services.
- Public registration creates employee accounts. Sign-in returns a seven-day JWT. Client routes check stored tokens for navigation. Express checks authorization and limits assignment/status changes to managers. Employees see own and assigned risk records. Scores are computed server-side from likelihood and impact; the ML result and AI advisory are separate.
- Models are User and Risk. User email has a unique index; Risk references creator and optional assignee. Risk status and severity are enumerated. Repository includes a trusted model artifact and training dataset.
- Configuration keys are `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `ML_SERVICE_URL`, `GEMINI_API_KEY`, `PORT` and `REACT_APP_API_URL`. Local tests injected temporary DB and JWT settings, and disabled Gemini.
- Start with [audit findings](AUDIT_REPORT.md), [tests](TEST_REPORT.md) and [Phase 02 plan](EXECUTION_PLAN.md). The browser and API observations are in [baseline/results.json](baseline/results.json).

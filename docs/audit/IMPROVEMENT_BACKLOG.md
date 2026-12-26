# Improvement backlog

See [Phase 01 findings](AUDIT_REPORT.md) for root causes and [current test evidence](TEST_REPORT.md) for verification.

| ID | Priority | Status | Implementation and remaining work |
|---|---|---|---|
| RN-01 | P1 | Implemented locally | Separate shared MongoDB quotas for registration and login. Regression covers concurrent requests, retry headers, independent buckets and recovery in the next window. Review trusted ingress addresses when deploying. |
| RN-02 | P1 | Implemented locally | Startup waits for MongoDB and indexes. Config checks fail early. Readiness follows connection state. Render blueprint selects the readiness endpoint. Actual Render rollout remains pending. |
| RN-03 | P1 | Implemented for backend | Node integration suite exercises real MongoDB and synthetic roles. Python unit tests cover inference success, invalid input and failure handling. Existing client lint and build passed. |
| RN-10 | P1 | Server production dependency gate passed; tooling follow-up open | Server production audit went from six entries to zero. Two moderate server development entries remain. Client audit went from 58 to 40, including 19 high and zero critical. Remaining client dependencies need individual build-time versus shipped-bundle triage. |
| RN-04 | P2 | Implemented | Create and edit share risk input validation. Invalid category, blank title, fractional score inputs, null and negative counts return 400. Regression checks persisted score after rejection. |
| RN-07 | P2 | Backend boundary implemented | Provider call has a 30-second deadline, typed and bounded output, and stable failure responses. Synthetic provider and local ML tests passed. Deployment owner still needs to review what organizational risk text is approved for external processing. |
| RN-05, RN-06, RN-08, RN-11 | P2 | Open | Unknown route recovery, measured list scaling, pinned Python model environment and mobile table usability. |
| RN-09 | P3 | Open | Visible product branding. |

No P0 finding was confirmed in Phase 01.

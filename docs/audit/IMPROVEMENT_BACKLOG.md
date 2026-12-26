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
| RN-06, RN-08, RN-11 | P2 | Open | Measured list scaling, pinned Python model environment and mobile table usability. |
| RN-09 | P3 | Open | Visible product branding. |

No P0 finding was confirmed in Phase 01.

## Phase 03 verification

| ID | Priority | Status | Evidence and remaining work |
|---|---|---|---|
| RN-05 | P2 | Implemented | Unknown paths rendered an empty body in the Phase 02 build. The fallback gives visitors a home link and signed-in users a dashboard link. |
| RN-12 | P2 | Implemented | Stored numeric zero failed the form's truthiness check. Blank selects are now checked separately from zero. Reporter-only actions match the API ownership rules. |
| RN-13 | P2 | Implemented | A create retry previously issued a second insert. A unique reporter-and-key index now allows concurrent retries to converge. The edit form uses a version to detect stale drafts. The API suite verifies conflicts and unchanged persisted score. |
| RN-14 | P2 | Implemented | The register's state updates could replace newer state from another row. Functional updates and pending controls keep row changes independent. Failed employee lookup leaves status controls available. The dashboard uses a grouped server summary and displays unresolved risks in its priority queue. |
| RN-07 | P2 | Implemented locally | The provider boundary rejects malformed predictions. Flask rejects invalid features. The details page labels advisory output and lets managers retry. Live credentials and approval for external risk text remain staging items. |
| RN-10 | P1 | Partial | Compatible Express and qs lockfile updates brought client advisories from 40 to 38. Remaining CRA advisories require separate build and development dependency triage. |
| RN-02 | P1 | Local configuration reviewed | The runtime floor and blueprint wiring were checked. Staging ingress, readiness and providers still need verification. |

# Audit changelog

## Phase 01

- Created the local improvement branch from the current main baseline.
- Added project state, prioritized audit, improvement backlog, test report and implementation sequence.
- Recorded locally rendered before screenshots and synthetic API/browser evidence under `baseline/`.
- Application source, lockfiles and deployment configuration were outside the audit write scope.

## Phase 02

- Added shared login/registration throttling, current-role checks, duplicate-safe registration, database-dependent readiness and safe API errors.
- Added backend validation, employee-only assignment, idempotent reassignment and conflict handling for concurrent saves.
- Updated the MongoDB driver through Mongoose 9 and applied compatible existing dependency updates. Added provider deadlines and output validation, local Node/MongoDB regressions and Flask model tests.
- Verified locally on synthetic data. See TEST_REPORT.md for tooling advisories and integration coverage.

## Phase 03

- Fixed zero-value edits, hid unavailable edit controls, added submission and update confirmation, and restored navigation from unknown routes.
- Added retry-safe creation and rejection of edits based on stale versions. Grouped dashboard counts in one database aggregation.
- Added score sorting and per-row feedback to the manager register. The dashboard priority queue now excludes resolved risks.
- Validated the ML inputs and output, exposed retry actions and clarified the advisory nature of both integrations.
- Updated compatible client development-server dependencies through the existing lockfile.

## Phase 04

- Unified RiskNexus branding and role navigation across public and workspace pages.
- Rebuilt narrow risk tables as labeled rows and made risk details reachable with links and keyboard focus.
- Grouped assessment forms, improved registration and save feedback, and clarified advisory boundaries in risk details.
- Prioritized unresolved work and separated it from organization-wide totals on the manager dashboard.

## Phase 05

- Added a bounded manager overview response and a compact register view. Reused the existing authorization and kept the original API responses available.
- Indexed both branches of the employee visibility query and moved manager page resources to lazy-loaded chunks.
- Consolidated session decoding, form choices and advisory request state. Added cleanup for abandoned reads and advisory retries.
- Added an isolated read benchmark and integration coverage for dashboard counts, compact projections, visibility and outbound cancellation.
- Scoped the patched Underscore version to the JSONPath dependency in the client build toolchain.

## Phase 06

Fixed legacy open-risk aggregation and equivalent-ID reassignment (c06da81), preserved valid sessions during service failures and refreshed changed roles (af19510), and cleared the development watcher advisories (9fa2205). Added deterministic concurrent HTTP write coverage and dashboard component regressions.

## Phase 06B

Added manager register pagination, server-side filtering and deterministic sorting. Added keyboard-accessible page navigation, loading and result counts, and page recovery when a filtered update removes the last row. Added API coverage for page boundaries, role restrictions and legacy Open status.

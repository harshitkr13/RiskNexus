# Phase 02 execution plan

1. Establish a repeatable local test harness with isolated MongoDB and synthetic users. Capture current route, ownership and scoring behavior before implementation. RN-03.
2. Triage production dependency advisories and apply compatible upgrades (RN-10). Harden startup and public authentication. Preserve JWT role behavior, forced employee registration and existing legitimate login UX. Verify Render readiness mapping with safe config. RN-01 and RN-02.
3. Correct API validation and unknown-route recovery in small commits. Compare response and navigation behavior against recorded fixtures. RN-04 and RN-05.
4. Tighten advisory integration and inference reproducibility, then measure DB queries before selecting a performance change. RN-07, RN-08 and RN-06.
5. Align the product name and check keyboard focus, narrow tables and responsive screenshots. RN-09 and RN-11.

Exit criteria include no regression in employee report/edit, manager assignment/status, assignee visibility, deterministic scoring, ML prediction, and graceful unavailable AI. Run build, lint and regression cases. Use synthetic data for demonstration. Phase 02 can start from this branch. Production release readiness requires the P1 work and verification gates.

## Phase 03 execution

1. Reproduce the zero-impact edit and unknown-route defects against the Phase 02 build.
2. Complete employee reporting and edit feedback, enforce retry and version checks at the API, then verify authorization and lifecycle behavior.
3. Verify manager queue filtering, prioritization, assignment and dashboard counts against the same fixtures.
4. Exercise the real local Flask model and simulated provider error cases. Verify the client and server dependency state, runtime requirement and production build.

Phase 04 can use the Phase 03 journeys as functional fixtures for design verification. Staging checks remain required before any release.

## Phase 04 design and validation

1. Capture isolated Phase 03 screens and identify navigation, mobile table and workflow barriers. Preserve the existing data, controls and score meaning.
2. Use a compact, neutral workspace with a forest-green action accent. The scoring matrix anchors the public page, followed by the report, prioritize and assign workflow. The workspace starts with navigation and the current task.
3. Use visible route selection, focus on client-side navigation and short control transitions. Honor the operating system reduced-motion setting. Use the same controls on touch and desktop.
4. Compare before and after across the browser route matrix. Verify keyboard access, operational workflows, backend and Python suites, lint and a clean production build. Stage Phase 05 only after visual acceptance.

## Phase 05 performance and maintainability

1. Compare isolated Phase 04 and Phase 05 builds and instrument the same local MongoDB, HTTP and browser paths.
2. Bound manager dashboard responses, return projected register rows and index employee visibility where the explain output demonstrates the need.
3. Reduce redundant frontend work and clean up abandoned advisory operations. Verify Phase 04 navigation, responsive behavior and business rules.
4. Audit client and server dependency trees and verify compatible patch changes. Keep unresolved toolchain and staging issues in the backlog.

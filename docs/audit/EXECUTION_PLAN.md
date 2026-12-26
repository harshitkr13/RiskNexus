# Phase 02 execution plan

1. Establish a repeatable local test harness with isolated MongoDB and synthetic users. Capture current route, ownership and scoring behavior before implementation. RN-03.
2. Triage production dependency advisories and apply compatible upgrades (RN-10). Harden startup and public authentication. Preserve JWT role behavior, forced employee registration and existing legitimate login UX. Verify Render readiness mapping with safe config. RN-01 and RN-02.
3. Correct API validation and unknown-route recovery in small commits. Compare response and navigation behavior against recorded fixtures. RN-04 and RN-05.
4. Tighten advisory integration and inference reproducibility, then measure DB queries before selecting a performance change. RN-07, RN-08 and RN-06.
5. Align the product name and check keyboard focus, narrow tables and responsive screenshots. RN-09 and RN-11.

Exit criteria include no regression in employee report/edit, manager assignment/status, assignee visibility, deterministic scoring, ML prediction, and graceful unavailable AI. Run build, lint and regression cases. Use synthetic data for demonstration. Phase 02 can start from this branch. Production release readiness requires the P1 work and verification gates.

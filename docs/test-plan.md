# Regression plan and risk matrix

Week 1: requirements, risk ranking, fixtures and reproducible environments.
Week 2: identity, browsing and basket behavior.
Week 3: pricing, checkout, concurrency and reversals.
Week 4: CI matrix, failure triage, evidence and release review.

| Risk | Priority | Coverage |
|---|---|---|
| Account and permission errors | Critical | API 01–22, 51, 56, UI 02, CY 02 |
| Incorrect inventory or totals | High | API 23–42, 55, UI 04–11 |
| Duplicate or failed payment | Critical | API 43–50, UI 03, 12, 14 |
| Incorrect refunds | Critical | API 51–54, UI 13 |
| Browse and discovery | Medium | UI 01, 04–09, 15, CY 01 |

Entry: healthy isolated environment, initial seed, available stock, no real data. The Node suite is an ordered scenario chain. Run the whole file. Cypress tests use fresh customers except for the demo login. The expected oracle for each automated case is its assertion at the linked file. Use the CSV for manual extensions and status tracking.

Exit target: all critical cases green, overall pass rate at least 98%, no unresolved critical defects, smoke under 5 minutes and regression under 20 minutes per browser. Measure flakiness over repeat runs, target below 2%. Exclude unexecuted cases from pass rate and report them separately. No release decision from SQLite alone.

Remote handoff: publish commit, environment, failed IDs, sanitized logs, business impact, owner and retest date. Reproduce a failed case on a fresh seed before classifying it as flaky.

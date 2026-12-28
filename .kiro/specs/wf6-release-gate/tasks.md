# Implementation Plan

## Overview

Workflow 6: integrated verification and release evidence (units I, J, K in `implimentation-plan.md`). Start only after workflows 1–5 are complete. Fix small issues in the owning files; report larger ones.

Rules: local only, no git, port 4700 only (never 3000), never touch `finomics-backend-java`, no db writes to existing data, no real payments/generation/publishing, never print `.env` values.

## Tasks

- [ ] 1. Core journey gate
  - [ ] 1.1 Visitor journey
    - Acceptance journey 1 from `implimentation-plan.md` at 1280 and 390 (768/1024 for header): hero without motion, tabs, industries, pause motion, JS off
  - [ ] 1.2 Sign-in journey
    - Journey 2: caption, image, Calendar Week deep links → login → exact URL and heading; plain login → Overview; invalid password; logout
  - [ ] 1.3 After-login journey
    - Journey 3: overview review count vs filtered Content list; three features via sidebar and mobile menu; calendar Month/Week/List with refresh and Back
  - [ ] 1.4 Report
    - Table: journey | viewport | command | expected | observed | VERIFIED / PARTIAL / BLOCKED; screenshots under `redesign-check/wf6/`

- [ ] 2. Remaining feature sweep
  - [ ] 2.1 Content, Review, Brand, Campaigns
    - Sidebar entry, primary action or reason unavailable, empty/error feedback, mobile, refresh
  - [ ] 2.2 Automation, Social accounts, Analytics, Billing, Settings
    - Same checks; no mutation of existing data

- [ ] 3. Release evidence
  - [ ] 3.1 Static checks
    - `npm run typecheck`, lint, unit tests; record pass/fail counts
  - [ ] 3.2 Production smoke
    - Isolated production build (not into the live `.next`) and smoke on an unused loopback port (not 3000, not 4700); LCP/CLS and bytes vs v2.1 budgets
  - [ ] 3.3 Demo verdict
    - Demo verdict separate from production readiness; append it to `implimentation-plan.md`; leave the dev demo running on 4700

## Notes

- Start only after workflows 1–5 are complete. The three journeys run side by side; the sweep's two halves run side by side.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["1.4"] },
    { "id": 2, "tasks": ["2.1", "2.2"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2"] },
    { "id": 5, "tasks": ["3.3"] }
  ]
}
```

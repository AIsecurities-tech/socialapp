# Implementation Plan

## Overview

Workflow 3: dashboard layout, sidebar and mobile menu (unit E navigation part in `implimentation-plan.md`). The overview page is already done.

Boundary: `apps/web/src/app/dashboard/layout.tsx`, `Sidebar.tsx`, `SidebarShell.tsx`, `GlobalUX.tsx`, `SmartAssistantFAB.tsx`, `lib/navigation.ts`, `lib/navigation.test.ts`. A previous worker was cancelled mid-edit here; read current state first.

Rules: local only, no git, port 4700 only (never 3000), don't start a second dev server, never touch `finomics-backend-java`, no db writes, never print `.env` values.

## Tasks

- [x] 1. Access gate
  - [x] 1.1 Activation redirect
    - Dashboard layout redirects to `/activation-pending` when the workspace subscription is `PENDING_ACTIVATION`; no redirect loop; other users unaffected
  - [x] 1.2 Test the decision
    - Unit test for the redirect decision helper; seeded owner still reaches `/dashboard`

- [x] 2. Navigation integrity
  - [x] 2.1 Route mapping
    - Every sidebar item maps to an existing `app/dashboard/**/page.tsx` route; labels match destinations; Calendar link compatible with `?view=`
  - [x] 2.2 Nav test
    - vitest in `lib/navigation.test.ts`: routes exist, no duplicate keys or hrefs, active-state matching for nested routes

- [ ] 3. Mobile menu
  - [x] 3.1 Accessible sheet
    - Menu button with aria-expanded/aria-controls, focus trapped while open, Escape closes, closes on selection, focus returns to the button, current page marked aria-current
  - [x] 3.2 FAB placement
    - Smart assistant button doesn't cover content or the mobile menu at 390; respects safe area
  - [~] 3.3 Browser check
    - Playwright on http://localhost:4700 with seeded login (creds from env): desktop 1280 sidebar and 390 mobile sheet open/select/close; screenshots under `redesign-check/wf3/`

## Notes

- Runs in parallel with workflows 1, 2, 4, 5. The layout gate (task 1) and nav mapping (task 2) use different files and run side by side.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1"] },
    { "id": 1, "tasks": ["1.2", "2.2"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["3.2"] },
    { "id": 4, "tasks": ["3.3"] }
  ]
}
```

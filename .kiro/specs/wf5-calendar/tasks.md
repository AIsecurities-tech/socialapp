# Implementation Plan

## Overview

Workflow 5: Calendar views and Fill Gaps (unit G in `implimentation-plan.md`).

Boundary: `apps/web/src/app/dashboard/calendar/*`, `lib/calendar-view*`, `app/api/calendar/fill/route.ts` (+ test), `scripts/check-calendar-ui.mts`. No writes to sidebar or layout files. A previous worker was cancelled mid-edit here; read current state first.

Rules: local only, no git, port 4700 only (never 3000), don't start a second dev server, never touch `finomics-backend-java`, no db writes, no live fill call, never print `.env` values.

## Tasks

- [x] 1. View URL contract
  - [x] 1.1 Fix the Week button
    - Reproduce by recording URL, selected button and rendered view after clicking Week; fix the root cause, not timeouts
  - [x] 1.2 One URL contract
    - `?view=month|week|list` plus a date anchor; unknown view → month; survives reload and back/forward (router.push + searchParams)
  - [x] 1.3 Prev / Today / Next
    - Move by month or week according to the view and update the URL
  - [x] 1.4 Unit tests
    - vitest for `lib/calendar-view` parsing, serialization and date stepping

- [ ] 2. Fill Gaps
  - [~] 2.1 Honest action
    - Rename to "Draft 2 posts"; confirm dialog shows count and credit cost; read-only roles see it disabled with a reason
  - [x] 2.2 Server guards
    - Check entitlement and credits before enqueue (402 when short); 409 for conflicts; partial enqueue reports `filled:1` with a link to Content, no silent retry; remove the `?? "free"` plan fallback
  - [x] 2.3 Route tests
    - Mocked tests for 402, 409, partial and full success, read-only role

- [ ] 3. Browser check
  - [~] 3.1 Calendar UI run
    - `scripts/check-calendar-ui.mts` on http://localhost:4700 with seeded login (creds from env): Month → Week → List, refresh, Back; URL, selected state and content agree; fill endpoint mocked

## Notes

- Runs in parallel with workflows 1–4. The route guards (2.2) and their tests (2.3) only touch the fill route, so they run beside the view work.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.2"] },
    { "id": 1, "tasks": ["1.2", "2.3"] },
    { "id": 2, "tasks": ["1.3"] },
    { "id": 3, "tasks": ["1.4"] },
    { "id": 4, "tasks": ["2.1"] },
    { "id": 5, "tasks": ["3.1"] }
  ]
}
```

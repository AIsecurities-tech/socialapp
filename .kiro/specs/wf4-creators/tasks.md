# Implementation Plan

## Overview

Workflow 4: Captions and Images creators (unit F in `implimentation-plan.md`).

Boundary: `apps/web/src/app/dashboard/content/create/*`, `dashboard/content/creative/*`, `ModuleGenerator.tsx`, `lib/hooks/useGenerationJob.ts` (+ test).

Rules: local only, no git, port 4700 only (never 3000), don't start a second dev server, never touch `finomics-backend-java`, no db writes, never call real generation, never print `.env` values.

## Tasks

- [x] 1. Shared generation hook
  - [x] 1.1 useGenerationJob states
    - idle / queued / working / completed / failed, mapped errors, cancel and reset; 11 vitest tests pass

- [x] 2. Caption creator
  - [x] 2.1 Caption form
    - Labelled brief, editable tone and platform, button "Generate · 1 credit" (read cost from existing config, don't hard-code if a source exists)
    - Input kept after validation failure; field-level errors; mapped server errors from the hook
  - [x] 2.2 Caption job states
    - Show queued, working, completed and failed honestly; result editable; no fake success

- [x] 3. Image creator
  - [x] 3.1 Image form
    - Prompt, aspect ratio, button "Generate · 5 credits"; when image generation is disabled, explain why and what to do
    - Input kept after validation failure; mapped errors
  - [x] 3.2 Image job states
    - Queued, working, completed (image preview) and failed states from the hook

- [ ] 4. Verification
  - [x] 4.1 Mocked browser test
    - Playwright on http://localhost:4700 with seeded login, generation endpoints mocked via `page.route` (no real generation): success and failure paths for both creators
  - [ ] 4.2 Mobile overflow
    - At 390 on the real routes, zero page-level horizontal overflow before and after fix; screenshots under `redesign-check/wf4/`

## Notes

- Runs in parallel with workflows 1, 2, 3, 5. The caption creator (`content/create`) and image creator (`content/creative`) are separate folders and run side by side.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1", "3.1"] },
    { "id": 2, "tasks": ["2.2", "3.2"] },
    { "id": 3, "tasks": ["4.1"] },
    { "id": 4, "tasks": ["4.2"] }
  ]
}
```

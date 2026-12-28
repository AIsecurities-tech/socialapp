# Implementation Plan

## Overview

Workflow 2: login page and return-to-feature (unit C in `implimentation-plan.md`).

Boundary: `apps/web/src/app/login/*`, `AuthShell`, `AuthBackdrop`, `SupportBubble`, `apps/web/src/middleware.ts`, `lib/login-destination*`, `scripts/e2e/login-continuation.mts`. A previous worker was cancelled mid-edit here; read current state and finish rather than rewrite.

Rules: local only, no git, port 4700 only (never 3000), don't start a second dev server, never touch `finomics-backend-java`, no db writes, never print `.env` values or credentials, no real OAuth.

## Tasks

- [x] 1. Login screen
  - [x] 1.1 Contextual heading
    - Heading from the `next` destination: "Sign in to open your calendar", "Sign in to write captions", "Sign in to create images", default "Sign in"
  - [x] 1.2 Form states
    - Labelled email/password fields with autocomplete, visible forgot-password link to the existing reset route
    - Pending state on submit (disabled button, "Signing in…"), error with role="alert" for invalid credentials
    - Only show OAuth providers that are configured; never trigger OAuth

- [x] 2. Destination handling
  - [x] 2.1 Keep path and query
    - Internal dashboard path and query survive (including `/dashboard/calendar?view=week`); external or malformed `next` is rejected
    - Plain login opens Overview; forced password reset and onboarding still take precedence
    - Middleware redirect to login carries `next` with the query
  - [x] 2.2 Unit tests
    - vitest for `lib/login-destination`: valid paths, query kept, external URLs, protocol-relative, encoded tricks, precedence

- [x] 3. Browser proof
  - [x] 3.1 Return-to-feature run
    - `scripts/e2e/login-continuation.mts` on http://localhost:4700, seeded creds read from env inside the script
    - Fresh context per destination: create, creative, `calendar?view=week` land on the exact URL and page heading; plain login → Overview
  - [x] 3.2 Negative paths
    - Invalid password shows the error; logout returns to public; refreshing a protected page while signed out goes to login with `next`

## Notes

- Runs in parallel with workflows 1, 3, 4, 5. The screen (task 1) and destination logic (task 2) use different files, so they run side by side; the browser proof waits for both.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1"] },
    { "id": 1, "tasks": ["1.2", "2.2"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["3.2"] }
  ]
}
```

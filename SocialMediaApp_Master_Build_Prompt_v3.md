# SocialMediaApp — Master Build Prompt v3
## Design-First, Phase-Gated, Playwright-Verified

---

## 0. WHAT CHANGED FROM v2

| Added | Why |
|---|---|
| Dedicated Design System phase (before any feature UI) | v2 let each phase invent its own UI; now one token system drives Landing, Client App, Login, Admin, Admin Login |
| Universal 5-step feature loop (below) applied to every feature, every phase | You asked: review → design → build → test → fix → retest, per feature, not per phase |
| Full feature checklist reattached per phase | Nothing from the original 71-section doc dropped — mapped so nothing is missed |
| Playwright test gate is now a hard exit criterion, not "manual GUI check" | Original said "test from GUI"; this makes it CI-enforced |
| Per-surface design spec (Landing / Login / Client App / Admin / Admin Login) | You explicitly want all 5 surfaces to look premium and distinct-but-consistent |

---

## 1. UNIVERSAL FEATURE LOOP — apply to EVERY feature in EVERY phase

This loop replaces "build everything then test at the end." No feature is marked done until it completes all 5 steps.

```
1. REVIEW    → Re-read the feature's requirement from this prompt. Confirm scope,
               inputs, outputs, edge cases, and which design surface it belongs to.
               Flag ambiguity before coding.
2. DESIGN    → Build/update the UI using the design tokens (Section 3). Static states
               first: default, loading, empty, error, success.
3. BUILD     → Implement UI + API + DB + auth/authorization for this feature only.
4. TEST      → Run Playwright E2E for this feature (happy path + 1 failure path)
               across desktop + mobile viewport. Also manual browser check in Chrome.
5. FIX/RETEST→ Any failure → fix → rerun full Playwright suite for the feature
               (not just the failing test) → confirm green before moving to next feature.
```

**Rule:** No feature enters "done" state without a Playwright spec file committed for it. No phase closes until every feature in it is "done."

---

## 2. GLOBAL ASSUMPTIONS (unchanged from v2)

- AWS primary, Terraform IaC, GitHub Actions CI/CD, dev/staging/prod environments.
- Secrets in AWS Secrets Manager only.
- Playwright test suite runs in CI on every PR; blocks merge on failure.
- Every phase deploys to `staging` — "done" means "verified in staging," not "works on localhost."

---

## 3. DESIGN SYSTEM (build in Phase 0.5, before any feature screens)

### 3.1 Tokens (single source, consumed by all 5 surfaces)

| Token category | Requirement |
|---|---|
| Color | Primary, secondary, accent, success, warning, error, neutral scale (50–950), light + dark mode. Avoid generic blue-only SaaS look — pick a distinctive primary (e.g. deep teal/indigo/emerald) + one accent. |
| Typography | Display font (headings) + body font, defined type scale (xs→5xl), consistent line-height/letter-spacing. |
| Spacing/Radius | 4/8pt spacing scale, consistent border-radius scale (sharp/soft/pill options). |
| Elevation | Shadow scale (flat, card, modal, popover). |
| Motion | Standard transition durations/easing; respect `prefers-reduced-motion`. |
| Iconography | One icon set (e.g. lucide) used everywhere — no mixing. |
| Components | Buttons, inputs, selects, tables, modals, toasts, tabs, cards, badges, empty states, skeleton loaders — built once in `packages/ui`, reused across all apps. |

### 3.2 Per-surface design direction

| Surface | Feel | Notes |
|---|---|---|
| **Landing (public)** | Premium, immersive, story-led — Apple-Intelligence-page energy but original branding | Large hero, scroll-triggered sections, strong CTA hierarchy, testimonials, pricing clarity |
| **Login/Signup (client)** | Minimal, fast, trustworthy | Single-column, social auth optional, clear error states, no marketing clutter |
| **Client App (post-login)** | Content-first, low cognitive load, confident typography (Paradigm-style editorial feel) | Sidebar nav + top bar, generous whitespace, strong empty states, visible credit/usage indicator |
| **Admin App (post-login)** | Dense-but-clean, data-forward (NeuroBank-style) | Data tables, charts, filters, dark-mode-first optional, clear danger-zone styling for destructive actions |
| **Admin Login** | Distinct from client login — visually signal "this is not the customer app" (different background/lockup), MFA step included | Prevents customer confusion, reinforces security boundary |

### 3.3 Design Exit Criteria (Phase 0.5)
- [ ] Token file (`packages/design-system`) consumed by web, admin builds — verified by inspecting compiled CSS variables, not just claimed
- [ ] Storybook (or equivalent) renders all base components in light + dark
- [ ] Playwright visual-regression baseline captured for each core component
- [ ] Lighthouse ≥ 90 on a sample page per surface

---

## 4. PHASE PLAN

Every phase below follows: **Review requirement → Apply design tokens → Build → Playwright test → Fix/retest → Deploy to staging → Exit criteria sign-off.**

### PHASE 0 — Infra & Repo Foundation
- Monorepo, Terraform (VPC/RDS/Redis/S3/ECR/ECS/Secrets Manager), CI/CD pipeline, Prisma init.
- **Exit:** `terraform apply` from CI succeeds; health check green in `dev`; Playwright harness installed and runs a smoke test against `dev`.

### PHASE 0.5 — Design System
- Section 3 above, in full.
- **Exit:** Section 3.3 criteria met.

### PHASE 1 — Landing Site
- Nav, Hero, Features, How It Works, Pricing (Stripe checkout links), Testimonials, FAQ, About, Contact, Book Demo, Footer.
- **Exit:** Playwright covers nav links, pricing CTA click → Stripe redirect, contact form submit, mobile/tablet/desktop viewport snapshots pass.

### PHASE 2 — Client Auth (Login/Signup)
- Signup, login, forgot/reset password, session, protected routes, workspace+brand auto-created on signup.
- **Exit:** Playwright: signup→verify→login→logout→session-expiry→wrong-password error state. `client → /admin` → 403 test included here, not deferred.

### PHASE 3 — AI Abstraction + Caption & Copy (first real feature)
- Single provider adapter, Brand Brain v1 (manual form), Caption & Copy generation, usage/credit ledger, job queue (SQS/BullMQ).
- **Exit:** Playwright: generate caption happy path, provider-timeout failure path shows real error (no fake success), credit deducted and visible in UI.

### PHASE 4 — Billing
- Stripe subscriptions, verified webhooks, plan→entitlement mapping, billing UI (plan, usage, upgrade, invoices).
- **Exit:** Playwright: upgrade flow, webhook replay idempotency test (backend), downgrade gates a feature within one request.

### PHASE 5 — Image Generation + Creative Studio
- Image provider adapter, fixed-template creative studio with brand color/logo overlay, S3 + CloudFront media.
- **Exit:** Playwright: free-plan real image generation test (no provider configured → explicit error state, verified by test, not skipped).

### PHASE 6 — Content Lifecycle: Calendar, Approval, Scheduling
- Draft→Review→Approved→Scheduled state machine, calendar (month/week/list), bulk approve.
- **Start social platform developer app reviews now (parallel, non-blocking).**
- **Exit:** Playwright: full state transition path, calendar renders scheduled items with no duplicate entries.

### PHASE 7 — Real Social Publishing (one platform)
- OAuth connect/disconnect/refresh, encrypted token storage, `publish()`/`getStatus()` contract.
- **Exit:** Playwright (with sandbox/test account): connect→schedule→confirm real publish status; token-refresh-on-expiry test.

### PHASE 8 — Admin App: Auth + Core Ops
- Separate admin login (distinct design, Section 3.2), MFA, users/workspaces list, suspend/enable, provider/API credential management (masked, encrypted), plans/credits editor, basic cost dashboard, audit log.
- **Exit:** Playwright: `client session → admin API` = 403 automated test; credential add/rotate leaves no plaintext in logs (grep CloudWatch export in test); MFA challenge required on admin login.

### PHASE 9 — Remaining Client Modules (one at a time, full loop each)
Social Post → Carousel → Advertisement → Reel/Video Studio → Bulk Generation/"Create My Month" → Automation Engine → Analytics.
Each sub-feature runs its own full 5-step loop before the next starts.

### PHASE 10 — Admin Scale Features
Website design studio (font/color/section editor, draft→preview→publish→rollback), prompt management + versioning, feature flags, multi-provider AI routing + fallback (only now, once 2+ providers exist), full analytics.

### PHASE 11 — Hardening & Launch
Threat model review, pen-test pass, accessibility audit (axe + manual), full Playwright regression suite across all 5 surfaces, load test, SOC2-readiness checklist if enterprise sales require it.

---

## 5. FULL FEATURE CHECKLIST (nothing dropped from original scope — mapped to phase)

| Feature | Phase |
|---|---|
| Landing + pricing + auth boundary | 1–2 |
| Brand Brain, Caption & Copy | 3 |
| Billing/webhooks/credits | 4 |
| Image gen + Creative Studio | 5 |
| Calendar/Approval/Scheduling | 6 |
| Real publishing (per platform) | 7, then repeat per platform in 9 |
| Admin auth/users/providers/credits/audit | 8 |
| Social Post, Carousel, Ads, Video/Reel, Bulk, Automation, Analytics | 9 |
| Website design studio, prompts, feature flags, multi-provider routing | 10 |
| Security/accessibility/perf hardening | 11 |
| Website/Instagram Analyzer, Notifications, Multi-brand/workspace limits | Insert into 3/6/9 respectively — not separate phases |

---

## 6. TEST STACK

- **Playwright** — E2E, all 5 surfaces, desktop + mobile viewports, visual regression baseline.
- **Vitest** — unit (routing logic, credit calc, plan limits, auth guards).
- **axe-core** — accessibility, run inside Playwright.
- **Stripe CLI / webhook replay** — billing idempotency.
- CI gate: PR blocked unless lint + typecheck + unit + Playwright all green.

---

## 7. DEFINITION OF DONE (per feature, per phase, per surface)

- [ ] Design tokens applied, no hardcoded colors/spacing
- [ ] Loading / empty / error / success states all built (no fake states)
- [ ] Playwright spec committed and green in CI
- [ ] Authorization boundary tested where relevant (client vs admin)
- [ ] Deployed and verified in `staging`
- [ ] No console errors, no duplicate modules/menus (Section 67 rule from original doc still applies)

---

## NEXT STEP
Say which to do first: (a) scaffold Phase 0 repo + Terraform now, or (b) build the Phase 0.5 design token set/component library first so every later phase has real components to build against.

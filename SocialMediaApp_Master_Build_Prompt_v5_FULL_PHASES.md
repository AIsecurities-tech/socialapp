# SocialMediaApp — Master Build Prompt v5 (FULL PHASE DETAIL)
## Design: JanSamarth-inspired indigo/dense/trust · Phase-Gated · Playwright-Verified

---

## 0. UNIVERSAL FEATURE LOOP (apply inside every phase, every feature)
```
1. REVIEW    → confirm scope, inputs, outputs, edge cases, target surface
2. DESIGN    → build UI on design tokens (Section A) — default/loading/empty/error/success states
3. BUILD     → UI + API + DB + authorization for this feature only
4. TEST      → Playwright happy path + 1 failure path, desktop+mobile
5. FIX/RETEST→ fix → rerun full feature's suite → green before next feature
```
No feature = "done" without a committed Playwright spec. No phase closes until every feature is done.

## GLOBAL ASSUMPTIONS
AWS · Terraform IaC · GitHub Actions CI/CD · dev/staging/prod envs · Secrets Manager only · Playwright blocks merge on failure · every phase deploys to `staging` before sign-off.

---

## SECTION A — DESIGN SYSTEM (built in Phase 0.5, referenced by every later phase)

**Tokens**
| Token | Value | Usage |
|---|---|---|
| primary-900 | #1A1D5C | Admin sidebar/header |
| primary-700 | #2D3079 | Primary brand — buttons, active nav, links |
| primary-500 | #3F44A8 | Hover |
| primary-100 | #E7E8F5 | Tinted bg, selected tiles |
| accent | #D97706 | High-contrast CTA (upgrade/publish/generate) |
| success/warning/error | #15803D / #B45309 / #B91C1C | Status states |
| neutral-50→950 | cool gray | Backgrounds, borders, text |

Typography: Sora (display) + Inter (body), scale 12/14/16/18/20/24/32/40/56. Spacing unit 4px. Card padding 16–20px, 1px visible borders (not borderless floating cards).

**Required components:** Button, Input, Select, Textarea, Table (dense default), Card, Modal, Toast, Tabs, Badge, Skeleton, StatTile, **CategoryTile**, **Stepper**, **TrustStrip**, **VerifiedBadge**, **AuditLogRow**.

**Per-surface direction**
| Surface | Direction |
|---|---|
| Landing | Indigo hero, category-tile feature grid, dense pricing table, trust strip |
| Client Login/Signup | Minimal single column, indigo button, trust microcopy |
| Client App | Indigo-900 sidebar, dense 4-col stat dashboard, CategoryTile Create hub, Stepper content flow, visible audit trail |
| Admin App | Darkest surface, dense tables, CategoryTile nav groups, credential cards with VerifiedBadge |
| Admin Login | Near-full primary-900 bg + amber divider, MFA as Stepper stage 2, "session logged and audited" messaging |

---

## PHASE 0 — Infra & Repo Foundation

**Objective:** Nothing gets built until infra + pipeline exist.

**Scope**
- Monorepo: `apps/web, apps/admin, apps/api, apps/worker`, `packages/ui, config, auth, database, ai, social, billing, storage, design-system, validation, types`
- Terraform: VPC, RDS PostgreSQL, ElastiCache Redis, S3, ECR, ECS/App Runner, ALB, Secrets Manager, IAM least-privilege roles, CloudWatch
- GitHub Actions: lint→typecheck→test→build→push ECR→terraform plan→manual gate→deploy
- Prisma schema init + migration pipeline

**Design:** N/A (infra phase)

**Test:** Playwright harness installed; smoke test hits health endpoint in `dev`.

**Exit Criteria**
- [ ] `terraform apply` from CI succeeds, zero manual console steps
- [ ] Health check 200 behind ALB in `dev`
- [ ] No secrets in repo/CI logs/container env dumps

**Rollback:** Terraform state in S3+DynamoDB lock; reapply last-good tag.

---

## PHASE 0.5 — Design System

**Objective:** One token/component system built before any feature screen exists.

**Scope:** All of Section A — tokens, components, Storybook, per-surface direction documented.

**Build:** `packages/design-system` published, consumed by `apps/web` and `apps/admin`.

**Test:** Playwright visual-regression baseline per component (light+dark). Lighthouse ≥90 sample page/surface.

**Exit Criteria**
- [ ] Token CSS variables compiled and consumed by both apps (inspect compiled CSS, not claimed)
- [ ] CategoryTile + Stepper reused in ≥2 surfaces each
- [ ] Admin login visually distinct from client login (screenshot diff)
- [ ] TrustStrip renders real logos, no placeholders

**Rollback:** Component versioning via package version pin; revert consuming apps to prior `design-system` version.

---

## PHASE 1 — Landing Site

**Objective:** Public site that converts, using indigo/trust design.

**Scope**
- Sections: Nav, Hero (indigo), category-tile feature grid, How It Works, AI capabilities, integrations, dense pricing comparison table (Stripe checkout links), testimonials, trust strip, FAQ, About, Contact, Book Demo, footer with quick links
- SEO: meta title/description/OG tags, sitemap, robots.txt

**Design:** Section A Landing direction. CategoryTile for feature grid, TrustStrip above footer.

**Build:** Static/SSR pages, CloudFront+S3 or ECS behind ALB, Route53+ACM.

**Test (Playwright):** nav link clicks, pricing CTA→Stripe redirect, contact form submit+validation, mobile/tablet/desktop snapshots.

**Exit Criteria**
- [ ] Lighthouse ≥90 mobile+desktop
- [ ] All quick-links resolve, no 404s
- [ ] Pricing→Stripe checkout redirect verified in `staging`

**Rollback:** Blue/green ECS revision + CloudFront invalidation.

---

## PHASE 2 — Client Authentication

**Objective:** Real signup/login before any AI feature.

**Scope:** Signup, login, forgot/reset password, session mgmt, protected `/app` routes, workspace+brand auto-created on signup.

**Design:** Section A Login direction — minimal, trust microcopy under form.

**Build:** Auth.js (or equivalent), Prisma User/Workspace/Membership tables, protected route middleware.

**Test (Playwright):** signup→verify→login→logout, session-expiry redirect, wrong-password error state, **`client session → /admin` returns 403/redirect** (hard requirement, not deferred).

**Exit Criteria**
- [ ] All auth flows pass in `staging`
- [ ] Admin-boundary test automated and green

**Rollback:** Feature-flag new auth flow; DB migrations additive-only.

---

## PHASE 3 — AI Abstraction + Caption & Copy

**Objective:** First real AI value, provider-agnostic, cost-tracked.

**Scope**
- `AIRequest → RoutingService → ProviderAdapter → Provider` — **start with ONE provider**
- Brand Brain v1: manual form (business description, tone, audience, offers)
- Caption & Copy module (platform, objective, tone, language → generate → variants → save) built via **Stepper** component (Intent→Brand Context→Generate→Review→Refine→Save)
- Usage/credit ledger (`Usage`, `CreditTransaction` tables)
- Job queue: SQS or BullMQ+Redis — generation never blocks request thread

**Design:** Stepper flow, dense stat tile showing credits remaining.

**Test (Playwright):** generate happy path end-to-end, provider-timeout shows real error (no fake success), credit deduction visible in UI immediately after generation.

**Exit Criteria**
- [ ] Real provider call verified in `staging` with provider/model/tokens/cost recorded
- [ ] Load test: 20 concurrent generations, no request-path blocking
- [ ] Credit ledger balances reconcile

**Rollback:** Feature flag off; additive migrations only.

---

## PHASE 4 — Billing

**Objective:** Convert to paying customers before building more AI modalities.

**Scope**
- Stripe subscriptions + checkout
- Verified webhooks: `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated/deleted`
- Plan→entitlement mapping table (config-driven, not hardcoded)
- Billing UI: current plan, dense usage tiles, upgrade CTA (accent color), invoice history

**Design:** Dense StatTile grid for usage; accent-colored upgrade CTA per Section A.

**Test (Playwright):** upgrade flow UI; backend test replays Stripe webhook via CLI for idempotency (dedupe by event ID); downgrade gates a feature within one subsequent request.

**Exit Criteria**
- [ ] Webhook signature verification tested
- [ ] Subscription state never trusted from client — DB is source of truth
- [ ] Idempotent replay confirmed (no double-credit)

**Rollback:** Webhook handler idempotent by design — safe to replay any event.

---

## PHASE 5 — Image Generation + Creative Studio

**Objective:** Second AI modality, real provider-backed only.

**Scope**
- Image provider adapter (Replicate/Runware/etc.) on same routing abstraction from Phase 3
- Creative Studio: fixed templates + brand color/logo overlay, aspect ratio selector, regenerate/edit/save
- S3 media storage, lifecycle policy, CloudFront delivery

**Design:** CategoryTile for template picker; Stepper for generate→review→apply-branding→save flow.

**Test (Playwright):** free-plan real image generation test — if no provider configured, UI must show explicit configuration-required error, verified by test (never a placeholder image).

**Exit Criteria**
- [ ] Real image generated and saved with traceable prompt/provider/cost metadata in `staging`
- [ ] Error state test passes when provider unconfigured

**Rollback:** Provider adapter swappable via config; feature flag disables module if provider fails.

---

## PHASE 6 — Calendar, Approval, Scheduling

**Objective:** Full content lifecycle UI, before touching publishing APIs.

**Scope**
- State machine: `Draft→Review→Approved→Scheduled` (server-enforced transitions)
- Calendar views: Month/Week/List
- Bulk approve/reject/regenerate
- AuditLogRow per content item (who approved, when, version history)
- **Parallel, non-blocking:** start Meta/TikTok/LinkedIn developer app review applications now — longest lead-time item

**Design:** AuditLogRow component on content detail; calendar uses dense StatTile-style day cells.

**Test (Playwright):** full state transition path, calendar renders scheduled items with zero duplicates, bulk-approve action test.

**Exit Criteria**
- [ ] State transitions enforced server-side, audit trail visible to client
- [ ] Social platform applications submitted (tracked, not blocking phase close)

**Rollback:** State machine changes additive; feature flag for bulk actions.

---

## PHASE 7 — Real Social Publishing (one platform first)

**Objective:** Ship real publishing for the fastest-approving platform only.

**Scope:** OAuth connect/disconnect/refresh, encrypted token storage (KMS/Secrets Manager envelope encryption), `connect()/disconnect()/getStatus()/publish()/schedule()/getAnalytics()/refreshToken()` contract, VerifiedBadge on connected accounts.

**Test (Playwright, sandbox account):** connect→schedule→confirm real publish status; token-refresh-on-expiry test; failed-publish shows true failure, never fake success.

**Exit Criteria**
- [ ] End-to-end real post confirmed via platform API response, not assumed
- [ ] Token refresh tested against actual expiry window

**Rollback:** Disconnect flow always available; publishing failures don't corrupt calendar state.

---

## PHASE 8 — Admin App: Auth + Core Ops

**Objective:** Minimum admin needed to operate the business.

**Scope**
- Admin login (Section A direction — near-full primary-900, amber divider), MFA as Stepper stage 2, separate subdomain
- Users/Workspaces list, view detail, suspend/enable, revoke sessions
- Provider/API credential management: add/edit/test-connection/rotate, VerifiedBadge + masked key + last-rotated timestamp, encrypted at rest
- Plans/credits editor (config-driven)
- Cost dashboard: AI spend by provider/day
- Audit log (all admin actions)

**Test (Playwright):** `client session → any admin API` = 403 (automated); credential rotate — grep exported CloudWatch logs in test confirms zero plaintext; MFA required and enforced on admin login.

**Exit Criteria**
- [ ] Admin/client authorization boundary automated-tested, not manually checked
- [ ] Credentials never appear in browser responses, frontend source, or logs (test-verified)

**Rollback:** Admin session revocation available instantly; credential rotation reversible via versioned secret history.

---

## PHASE 9 — Remaining Client Modules (one at a time, full loop each)

Build sequentially — each completes its own full 5-step loop before the next starts:

| Sub-phase | Module | Key exit test |
|---|---|---|
| 9.1 | Social Post | Multi-platform variant generation, Playwright covers platform-specific output |
| 9.2 | Carousel | Multi-slide copy generation + reorder UI tested |
| 9.3 | Advertisement | Ad copy + creative package generation tested |
| 9.4 | Reel/Video Studio | Script/scene/voiceover pipeline via provider abstraction; real provider test or explicit "not configured" state |
| 9.5 | Bulk Generation / "Create My Month" | Config→generate→review→approve→calendar flow; similarity-check against repetition tested |
| 9.6 | Automation Engine | Trigger→generate→validate→review→schedule→publish; execution history visible |
| 9.7 | Analytics | Real connected-platform data only — no fabricated metrics; empty state when no data |

**Exit Criteria (per sub-phase):** Definition of Done (Section D) fully met before next sub-phase starts.

---

## PHASE 10 — Admin Scale Features

**Objective:** Operational depth once revenue justifies it.

**Scope**
- Website design studio: font/color/section editor, draft→preview→publish→rollback, desktop/tablet/mobile preview frames
- Prompt management: versioning, draft/publish/rollback, audit history
- Feature flags: global/plan/workspace/user/percentage rollout
- Multi-provider AI routing + fallback (build only once ≥2 providers actually integrated)
- Full analytics: product, AI cost, revenue, content

**Test (Playwright):** website editor draft→preview→publish→rollback cycle confirmed reflected on live public site; feature flag toggling verified per scope.

**Exit Criteria**
- [ ] Website publish/rollback round-trip verified against actual public site
- [ ] Provider fallback triggers correctly on simulated primary failure

**Rollback:** Website studio maintains version history — one-click rollback to any prior published version.

---

## PHASE 11 — Hardening & Launch

**Objective:** Production-grade before public GA.

**Scope**
- Threat model review, external/internal pen-test pass
- Accessibility audit: axe-core automated + manual screen-reader pass
- Full Playwright regression across all 5 surfaces
- Load test (target concurrent users defined per business plan)
- SOC2-readiness checklist if enterprise sales require it

**Exit Criteria**
- [ ] Pen-test findings closed or explicitly risk-accepted
- [ ] Full regression suite green across Landing/Login/Client/Admin/Admin-Login
- [ ] Load test meets target without degraded latency

---

## SECTION B — FULL FEATURE CHECKLIST (mapped to phase, nothing dropped)

| Feature | Phase |
|---|---|
| Landing + pricing + auth boundary | 1–2 |
| Brand Brain, Caption & Copy | 3 |
| Billing/webhooks/credits | 4 |
| Image gen + Creative Studio | 5 |
| Calendar/Approval/Scheduling | 6 |
| Real publishing (per platform) | 7, then 9.1+ per platform |
| Admin auth/users/providers/credits/audit | 8 |
| Social Post, Carousel, Ads, Video, Bulk, Automation, Analytics | 9.1–9.7 |
| Website studio, prompts, feature flags, multi-provider routing | 10 |
| Security/accessibility/perf hardening | 11 |
| Website/Instagram Analyzer, Notifications, Multi-brand limits | Inserted into 3, 6, 9 respectively |

---

## SECTION C — TEST STACK
Playwright (E2E, all 5 surfaces, desktop+mobile, visual regression) · Vitest (unit) · axe-core (accessibility, in-Playwright) · Stripe CLI (webhook idempotency). CI gate: lint+typecheck+unit+Playwright all green or PR is blocked.

---

## SECTION D — DEFINITION OF DONE (every feature/phase/surface)
- [ ] Design tokens applied, no hardcoded colors/spacing
- [ ] Loading/empty/error/success states built
- [ ] Playwright spec committed and green in CI
- [ ] Authorization boundary tested where relevant
- [ ] Deployed and verified in `staging`
- [ ] No console errors, no duplicate modules/menus

---

## NEXT STEP
(a) Visual mockup of Landing hero + Client dashboard in indigo/dense style before coding, or
(b) start Phase 0 — scaffold repo + Terraform now.

---

# ADDENDUM v5.1 — SCOPE ADDITIONS (ADDITIVE ONLY)

> These sections **add to** everything above. Nothing previously specified is
> removed, reduced, or superseded. No existing feature, section, or detail may be
> deleted from any surface — Landing, Client Login, Client App, Admin Login, or
> Admin App — while implementing this addendum.

---

## SECTION E — SUPER ADMIN SCOPE & RESPONSIBILITIES

The Super Admin role owns the entire operational control plane. These
capabilities are **exclusive to Super Admin** and must be enforced at the route
layer (not only in middleware or the UI).

**Core responsibilities**
- Admin authentication
- Super Admin dashboard
- User / workspace administration
- Provider / API management
- AI routing

**Exclusive capabilities**
| Capability | Notes |
|---|---|
| Open admin dashboard | Separate surface, separate identity, separate secret |
| View admin routes | All panel routes behind an authenticated admin session |
| Call admin APIs | Every privileged handler re-validates identity + role server-side |
| Manage AI provider keys | Environment/secret-store managed; never rendered to the browser |
| Change system prompts | Prompt management with versioning + audit history |
| Change platform pricing | Plans, entitlements, credit allocations |
| Modify other users | Enable/disable, suspend workspace, role changes, revoke sessions |
| Modify system design | Platform design system + website editor |
| Platform-level analytics | Product, content, revenue, usage |
| Provider costs | AI spend by provider/day/plan |
| Audit logs outside own scope | Full cross-workspace audit visibility |
| Admin settings | Security settings, feature flags, system configuration |

**Required Super Admin surfaces**
1. Admin authentication (+ MFA)
2. Super Admin dashboard
3. User / workspace administration
4. Provider / API management
5. AI routing configuration
6. Billing / plan management
7. Credits & usage administration
8. Prompt management
9. Templates
10. Platform design system
11. Website editor
12. Client UI configuration
13. Admin UI configuration
14. Jobs (queue visibility, retries, dead-letter)
15. Analytics
16. Costs
17. Health
18. Audit logs
19. Security settings
20. Feature flags
21. System configuration

**Exit criteria**
- [ ] Every capability above is reachable from admin navigation
- [ ] Each privileged route enforces `SUPER_ADMIN` server-side and writes an audit event
- [ ] A non-super `ADMIN` session is rejected with 403 on every exclusive route (Playwright-verified)

---

## SECTION F — LANDING WEBSITE REQUIRED SECTIONS

The public website must include **at minimum** all seventeen sections below.
Sections may be visually combined, but every item must be present, populated,
and reachable.

| # | Section | Requirement |
|---|---|---|
| 1 | Navigation | Sticky, accessible, mobile menu |
| 2 | Hero | Indigo, primary CTA |
| 3 | Product overview | What it is, who it is for |
| 4 | Features | CategoryTile grid |
| 5 | How It Works | Stepped/gated flow |
| 6 | AI capabilities | Explicit provider-backed capability list |
| 7 | Content workflow | Draft → Review → Approved → Scheduled → Published |
| 8 | Platform integrations | Per-platform status, honest availability |
| 9 | Pricing | Dense comparison table |
| 10 | Testimonials / social proof | Data-driven; honest empty state until real entries exist |
| 11 | FAQ | Expandable, keyboard accessible |
| 12 | About Us | Company/product positioning |
| 13 | Contact Us | Working form, persisted + validated |
| 14 | Book Demo | Working request flow, persisted + validated |
| 15 | Final CTA | Conversion close |
| 16 | Footer | Grouped links, legal, copyright |
| 17 | Quick Links | All required links below |

**Required quick links (all must resolve, zero 404s)**
`Home` · `Features` · `How It Works` · `Pricing` · `About` · `FAQ` · `Contact` ·
`Book Demo` · `Login` · `Sign Up`

**Exit criteria**
- [ ] All 17 sections present and populated
- [ ] All 10 quick links resolve (Playwright-verified, desktop + mobile)
- [ ] Contact and Book Demo submissions persist and show validation + success + error states
- [ ] Social proof renders real data or an honest empty state — never invented quotes

---

## SECTION G — CLIENT APPLICATION NAVIGATION (ONE CLEAN SYSTEM)

Exactly **one** navigation system. Do **not** create a separate top-level menu
for every content subtype. Required information architecture:

```
Home                  Overview · Getting Started · Recent Activity
Create                Caption & Copy · Social Post · Content Ideas · Carousel ·
                      Advertisement · Image · Creative · Reel & Video · Repurpose
Content               All Content · Drafts · Review · Approved · Scheduled · Published
Calendar              Month · Week · List
Automation            My Automations · Automation Recipes · Runs & History
Brand                 Brand Brain · Brand Assets · Brand Guidelines ·
                      Website/Instagram Analyzer
Social Accounts       Connected Accounts · Platforms · Connection Status
Analytics             Performance · Audience · Content Results
Billing               Current Plan · Usage & Credits · Upgrade · Billing History
Settings              Profile · Security · Notifications · Workspace · Preferences
```

**Rules**
- Ten top-level groups exactly as listed; sub-items live inside their group
- No duplicate modules or duplicate menus anywhere in the app
- Every nav item resolves to a real screen with loading/empty/error/success states
- Capabilities that are not yet available must be visibly and truthfully marked,
  never silently linked to a dead route

**Exit criteria**
- [ ] All ten groups and every sub-item render and resolve
- [ ] No route in navigation returns 404 or an empty shell
- [ ] Active group/sub-item state is correct on desktop and mobile

---

## SECTION H — CLIENT "INSTANTLY CREATE" EXPERIENCE

The client app must expose a prominent creation area. Group similar capabilities
into **four** modules — do not create many duplicate screens.

**H.1 Copy & Content** (one module)
Professional captions · Promotional copy · Educational copy · Product/service
copy · Testimonials · Announcements · Festival/seasonal copy · Local-event copy ·
Questions · Poll ideas · Story ideas · Hashtags · CTAs · Content ideas

**H.2 Visual Content** (one module)
AI image generation · Promotional posters · Festival creatives · Branded images ·
Social graphics · Ad creatives · Templates · Image variations · Brand application

**H.3 Video** (one module)
Reel concepts · Reel scripts · Hooks · Scene breakdown · Voiceover · Captions ·
Subtitles · Music metadata · Reel cover · Short-form video generation where
provider support exists

**H.4 Structured Content** (one module)
Carousels · Multi-slide copy · Ad copy packages · Campaign content

**Rules**
- Four modules, each with an internal type/preset selector — not one screen per type
- Every preset maps to a real generation request through the Phase 3 routing
  abstraction; unsupported modalities return an explicit "not configured" state
- Credits are checked before enqueue and the ledger is visible to the client

**Exit criteria**
- [ ] Four modules only; all presets selectable inside them
- [ ] Each module's happy path and one failure path are Playwright-covered
- [ ] No fabricated output anywhere: real provider result or explicit error

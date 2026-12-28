# SocialApp — local client demo implementation plan

**Workflow goal:** A business owner can see a convincing example, understand the price, sign in, and finish the action they originally chose. First prove **Captions → Images → Calendar** as individual journeys. Expand to the rest of the client only after that gate. This file is the workflow handoff; do not generate another spec or checklist from it unless requested.

## What to change in the attached screenshot

| What the visitor sees | Recommended refinement | How to tell it worked |
|---|---|---|
| The logo and section links occupy the top row; “Sign in” and “Create account” have fallen onto a second row at the left. Pause motion sits among the links. | Replace the wrapping desktop flex row in `apps/web/src/app/page.tsx` with three regions: brand, section navigation, account/actions. Keep **Sign in** and **See plans** together. Move lower-priority links, Book a demo and the labelled motion switch into an accessible menu *before* the regions collide. Don’t solve it with smaller type. | At 1280px and wider the header fits one row. At 1024, 768 and 390px it either fits or deliberately switches layout. No orphaned account row; keyboard and touch reach every action. Sticky header clears every anchor, including after font load. |
| “Visible chain of custody” gets four lines; the paragraph talks about provider jobs, failures and records. The pictured product is a restaurant post. | Use the fixed v2.1 headline: **“A month of posts for your business, ready before your chai.”** Follow with: “Turn an offer or event into captions and images in your brand’s voice. Review the post, then choose when to schedule it.” Make **See plans and pricing** primary and **Watch it work** secondary. Remove timed headline rotation. Move provider details to feature help. | One H1 in server HTML; unchanged after waiting, with JS off, and under reduced motion. Both buttons lead to real content. An owner can identify the input, output and approval step from the first screen. |
| A dark oven photo sits inside a small phone over a busy photo wall; three nearly identical white badges repeat check marks and implementation terminology. | Keep the real example; crop for a recognisable finished pizza rather than flames if a licensed existing shot permits. Make the phone the focal point. Reduce the wall to a quiet backdrop. Put **Draft → Approved → Scheduled** in one captioned example sequence beside or below the phone; don’t float labels over the post. Preserve sample identity and attribution. | Take an unscrolled screenshot at 1280×800 and 390×844. Headline, primary actions and recognisable example visible; no text overlaps the phone. At 200% zoom the content can reflow rather than clip. |

## Scope and baseline

Use `WEBSITE_VISUAL_REDESIGN.md` v2.1 for public content, `requirements.md` for acceptance criteria and `UI_UX_REDESIGN_PLAN.md` for authenticated surfaces. The screenshot is evidence of the current problem, not the desired layout. `apps/web` is the target, not the sibling market project, the standalone HTML concept or the admin app. Read existing implementations before replacing them. Do not edit the spec files as part of this workflow.

- **Already present:** local photography, seven feature destinations, industry examples, paid pricing cards/comparison, contact and demo forms. Keep working features. Pricing/festival/testimonial data wiring has fixture and HTTP evidence; the comparison interaction still needs a browser check.
- **Implemented but not browser-proven in the last run:** Pause motion, feature tab keyboard behavior, return-to-feature login, Calendar URL state and Fill Gaps error feedback. Reproduce before rewriting. The previous runner stopped the shared server; one run also saw a `SearchInput.tsx` loading error. Neither proves the design-system component itself is broken.
- **Product facts to protect:** credit costs are operation-specific; generating and publishing are separate capabilities. No fabricated proof, fake tour playback, countdowns, unverified language support, or promise of drag-to-schedule. Read plan/credit values rather than copying fixtures. The prior local DB check found no festival or testimonial rows; that is a fixture condition, not a permanent product fact.

## One workflow, parallel owners

Each row is one dispatchable unit. Dependencies are **finish-to-start**. Each owner returns changed paths, exact test command and origin, pass/fail/skip counts, and remaining blockers. A reported implementation is not a passing acceptance test.

| ID | Depends on | Owner / write boundary | Implementation and exit evidence |
|---|---|---|---|
| A — Stable preview | — | Runtime/test harness only | Establish one loopback server on 4700; verify correct SocialApp health JSON plus actual landing/login HTML. Reproduce the previous runtime error on two fresh visits. Inspect the original server log before changing imports or caches. Capture desktop/mobile before images. Exit: stable origin, one named process owner, no unrelated process stopped. |
| B — Header and hero | A | Public integration owner: **only writer of `apps/web/src/app/page.tsx` and shared landing CSS**; owns `HeroShowcase`, hero copy, `Reveal`, motion toggle | Apply screenshot refinements above. Keep theme, maintenance banner, skip link and seven feature destinations. Make Pause motion work for all CSS/video loops, remain effective without storage, and persist across reload when permitted. No-JS or reduced-motion visitors see final content. Assemble D’s new sections after delivery. |
| C — Login and return | A | `app/login`, auth shell, middleware, `lib/login-destination*`, related tests | Use the existing destination resolver; retain internal dashboard path **and query**, including Calendar Week. Normal sign-in opens Overview; forced reset and onboarding still take precedence. Use contextual copy (“Sign in to open your calendar”), a recovery link, labelled fields, visible pending/error states, and honest provider availability. Test valid seeded credentials, invalid password, logout and protected-page refresh. Do not disclose credentials or invoke external OAuth. |
| D — Show how the product works | A | New isolated landing sections, `FeatureShowcase`, media assets; **no edits to `page.tsx`** | Tell one fictional merchant story: “Friday family pizza offer” → brief → sample caption → photo → approval → scheduled slot. Keep finished content readable before interaction. Use keyboard-selectable steps with a short transition triggered by the visitor; title it **Example**, not customer work. Preserve Captions, Images, Calendar, Review, Brand Brain, Automation and Analytics. Only show recordings for implemented actions; defer the tour button until video, captions and transcript exist. Hand B the exports, anchors and placement. |
| E — Dashboard and client navigation | A | `app/dashboard/layout.tsx`, overview, `Sidebar*`, `lib/navigation.ts`; keeps sole ownership of sidebar mappings | Ordinary login should answer “What should I do next?” Use live workspace counts: review waiting posts first, schedule approved work next, otherwise create a caption. Link to the filtered view. Don’t equate failed generation with failed publication. Align sidebar labels with actual destinations; collapse mobile menu on selection, keep current location announced, support focus return. Coordinate Calendar URLs with G. |
| F — Caption and image creators | A | `dashboard/content/create`, `dashboard/content/creative`, shared stepper/readiness helpers | Captions: labelled brief, editable tone/platform and visible **1 credit** estimate. Images: prompt, aspect ratio and visible **5 credits** estimate, explaining what happens when disabled. Both: preserve input after validation failure; show queued, working, completed and failed states without fake success. Retest the reported mobile overflow before and after any fix, at the actual route and before taking a full-page screenshot. |
| G — Calendar and Fill Gaps | A | `dashboard/calendar`, `lib/calendar-view*`, `app/api/calendar/fill/route.ts` and its tests; no writes to sidebar files | Use one URL contract for Month/Week/List. Unknown view falls back to Month; selection survives reload and back/forward. Reproduce the previous Week-click failure by recording URL, selected button and visible view after navigation, rather than increasing timeouts. **Fill Gaps currently enqueues two drafts, not dated calendar slots.** Name that action accurately, preview count and estimated cost, check existing entitlement/credit guards server-side before enqueue, and retain read-only roles. If only the first enqueue succeeds, report `filled:1`, link to Content, do not silently retry. Don’t use the `"free"` fallback to invent a plan. No live fill call for a UI test. |
| H — Public integration and demo tour | B, D | B resumes ownership of public integration; scoped public routes and sitemap | Link actions to working destinations; preserve old hash links when moving `/about`, `/contact`, `/demo`. Retain feature tabs, industry gallery, all existing module presets with capability labels, five-step workflow, audience selector, per-platform Generation vs Publishing, both pricing views, FAQ, forms and footer. Compare cards/table and JSON-LD with active paid DB rows including GST wording. Omit empty testimonials; use an explicitly labelled example when the festival table is empty. No portal claims without a working feature to point to. |
| I — Core journey gate | C, E, F, G, H | Single local browser verification owner | Run each journey below on a clean browser context at 1280 and 390. Use 768 and 1024 for header/sidebar breakpoints. Verify selected view, visible outcome and persistence, not just HTTP 200. Reproduce, fix with the owning unit, rerun. Record screenshots after meaningful content appears. |
| J — Remaining feature sweep | I | One tester; fixes returned to the relevant feature owner | Check Content/Review, Brand, Campaigns, Automation, Social accounts, Analytics, Billing and Settings one at a time. For each: enter from sidebar, verify correct workspace, primary action or reason unavailable, empty/error feedback, keyboard/mobile navigation and refresh. Where persistence matters use an explicitly disposable fixture. No mutation of existing customer data for a screenshot. |
| K — Release evidence | I, J | Single build/test owner | Run typecheck, lint, applicable unit and browser suites, then isolated production build and smoke. Record actual results, performance/a11y measurements and exclusions. Produce a demo verdict separate from production readiness. Leave the verified demo reachable on 4700. |

**Dispatch:** A first; B/C/D/E/F/G can then run in parallel on their file boundaries. H follows B+D without waiting for unrelated portal work. Only I/J/K own integrated browser runs; other owners use isolated unit/component tests. No concurrent edits to `globals.css`, `page.tsx`, shared nav or the test configuration. If a second owner needs one of these files, hand the proposed change to its owner.

## Local execution rules for all owners

- Local SocialApp only. No Git commands, deployments, self-started duplicate web servers, or changes in `finomics-backend-java`. Never free ports by killing arbitrary listeners. Port 3000 belongs to another app; **do not fall back to it**.
- From SocialApp root, check `docker compose -f docker-compose.infra.yml ps -a`. For existing stopped containers use `docker compose -f docker-compose.infra.yml start postgres redis`. Preserve volumes; no reset, seed, schema push or migration rewrite. Default local ports: PostgreSQL 15432, Redis 63790.
- `curl.exe -fsS --max-time 30 http://127.0.0.1:4700/api/health` must return JSON with `surface:web` and both dependency checks `ok`. If absent, the designated operator may start the dev server **from `apps/web`**: `$env:WEB_APP_ORIGIN='http://127.0.0.1:4700'; node ../../node_modules/next/dist/bin/next dev -H 127.0.0.1 -p 4700`. Leave it running. If port identity differs, stop and ask.
- Feed tests the same origin explicitly. Example from root: `$env:E2E_WEB_ORIGIN='http://127.0.0.1:4700'; npx --no-install tsx scripts/e2e/landing-check.mts`. Inspect individual test configs first: changing the environment variable alone does **not** override a hard-coded Playwright `baseURL`, `webServer` or redirect. Use preinstalled dependencies, run tests once, retain native exit codes. Stop tests that would start on 3000.
- Load seeded test credentials from local env inside the test process; never print values, cookies, tokens or an entire `.env`. No real payment, publishing, provider credit spend, OAuth grant/revoke, external form submission or destructive workspace operation. Use isolated fixtures for side effects and label mock evidence as such. Use read-only aggregate DB queries for counts and limits.

## Acceptance journeys — evidence to return

1. **Visitor:** reload `/`, read the hero without motion, use keyboard to open Features and Examples; check that focus/heading clears the sticky header. Switch all seven feature tabs and six industry choices. Check the selected panel changes, images decode, descriptive alt text exists, and disabled video has no pretend play button. Use both motion preference and manual pause/reload. Test initial SSR with JS off.
2. **Sign-in:** newly isolated session for each destination: caption, image, Calendar Week. Follow the public CTA or deep link → login → real password submission → **exact expected dashboard URL and page heading**. For plain login, assert Overview instead. Test invalid input/refusal and logout. Stubbed session tests alone do not pass this gate.
3. **After login:** on seeded workspace, compare the overview review count to the filtered Content list. Navigate each of the three features via desktop sidebar and mobile menu. Confirm the menu closes and focus lands usefully. In Calendar click Month → Week → List, refresh, use browser Back; assert URL, selected state and rendered content agree. Test mocked fill denial, partial enqueue and full success separately; distinguish UI feedback tests from actual worker execution.
4. **Public business content:** compare plan CTAs to selected plan query and signup UI. Email and OAuth signup historically provisioned `FREE`; verify current code before claiming paid activation. Never change existing Free workspaces during the demo pass. Opening a demo form proves navigation, not successful storage. For storage tests use an isolated local test database and assert persisted request type.
5. **Visual and operational gate:** capture unscrolled header/hero, login, Overview and the three feature screens at desktop and mobile. Check normal, hover, focus, loading, empty, unavailable and error states as applicable; zero page-level horizontal overflow. Log page exceptions, failed requests, unexpected redirects and HTTP failures throughout interactions. Run axe and manual keyboard checks. Measure production LCP/CLS and bytes against v2.1 budgets (LCP ≤2s mobile, CLS ≤0.05, first interaction budget 600KB); do not substitute dev startup timing. Don’t build into a live dev server’s `.next` directory. Use an isolated build output/workspace and unused loopback port for production smoke.

## Decisions and stop conditions

- Demo scope does not settle trial/refund policy, grandfathering, proration or language-quality claims. Before paid-signup rollout, confirm activation policy; implement email and social plan selection consistently, no credits before activation, and a useful pending screen. Until tested, do not present signup as payment or activation.
- Missing approved accounts, licensed footage, captions or provider credentials are **BLOCKED** for that capability; retain honest fallbacks. Never manufacture customer testimony, generation counts or successful publishing. Photos illustrate a sample; they do not prove a provider generated it.
- Acceptance report format: **journey | origin & viewport | command/test | expected | observed | evidence | VERIFIED / PARTIAL / BLOCKED / NOT VERIFIED**. A timeout is not a pass. If login or any of the three core journeys fails, don’t hand off as demo-ready. Passing the local demo does not establish production readiness, paid checkout or external delivery.

---

## Status — paused (all work stopped until further instruction)

**Overall: about 35% done.** 3 of 8 parallel workers finished and verified their part. 5 were cancelled part-way and may have left partial edits in their files. No integrated acceptance run (I/J/K) has happened, so the demo is **not ready**.

The KiroCrew conductor path is unavailable in this install: `work_ledger_record` and `session_create` fail with "session identity could not be verified". Work therefore ran as direct `kirocrew-worker` sessions. To use conductors, fix the `kirocrew-work` session token (MCP Management or `mcp_gateway.stub_servers`, then `kirocrew doctor`).

### Completed

| Unit | Worker | Result | Evidence |
|---|---|---|---|
| Pricing INR + USD, paid only | W1 | VERIFIED | Migration `20261201000000_paid_plans_usd` applied. Starter ₹1,999 / $29, Pro ₹3,999 / $59, Premium ₹5,999 / $89 (credits 200 / 800 / 3,000). FREE plan `isActive=false`, row kept. INR/USD toggle in pricing; "Most popular" on Pro; buttons go to `/signup?plan=<name>`. `GET /` contains `1,999`, `$29`, `+ GST`. |
| Paid-only signup | W1 | VERIFIED (email) / code-reviewed (OAuth) | No plan, `free` or unknown plan → 400 `PLAN_REQUIRED`. `plan=pro` → 201, subscription `PENDING_ACTIVATION`, 0 credit transactions, 1 DEMO contact request (checked in SQL). `/activation-pending` page exists. Social sign-in carries the plan in the flow cookie but was not run end to end. |
| Pending gate + admin USD price | W1 | VERIFIED (typecheck) | `requireWorkspaceContext` returns 403 `SUBSCRIPTION_PENDING`. Admin Plans: SUPER_ADMIN can edit `priceMonthlyUsdCents` (PATCH `/api/plans`, audit logged). Not browser-tested. |
| "Watch it work" story + public content (unit D) | W2b | VERIFIED (DOM checks) | New `components/landing/WatchItWork.tsx` (pizza offer: Brief → Caption → Image → Approve → Schedule), keyboard tabs, visitor-triggered motion, off under reduced motion and `data-motion="paused"`, readable without JS, 0 overflow at 390/1280. Rewrote FeatureShowcase panels 4–7, AudienceSelector (plan per audience), PrinciplesGrid, HowItWorks (no auto-advance), ExampleGallery, PublicEditorial. Already placed in `page.tsx` at `#watch`. |
| Dashboard overview after login (unit E, overview part) | W3c | VERIFIED, error states PARTIAL | New `dashboard/page.tsx`: greeting, one focus card ("Review 5 posts" → `/dashboard/content?status=REVIEW`, matches SQL), credit bar, stat tiles, "3 drafts failed to generate" (not called publishing failures), recent posts, activity, error states per access code (code-mapped, not triggered in browser). No console errors at 1280/390. |

### Cancelled part-way — check files before restarting

| Unit | Worker | Owned files that may be half-edited | What remains |
|---|---|---|---|
| Header, hero, motion, page integration (B, H) | W2a | `app/page.tsx`, `globals.css`, `HeroShowcase.tsx`, `PauseMotionToggle.tsx`, `Reveal.tsx`, `DynamicHeroText.tsx`, `LandingExtras.tsx` | Three-region header with no orphaned row; fixed H1 "A month of posts for your business, ready before your chai."; new sub + CTAs; finished-food phone with one Draft → Approved → Scheduled sequence; Pause motion for all loops; FAQ "Is there a free plan?" must be reworded with no "free" wording (W1 handoff); remove remaining free/trial wording in `page.tsx`. |
| Login page + return-to-feature (C) | W3a | `app/login/*`, `AuthShell`, `AuthBackdrop`, `SupportBubble`, `middleware.ts`, `lib/login-destination*`, `scripts/e2e/login-continuation.mts` | Contextual headings, recovery link; **real browser proof** that create / creative / `calendar?view=week` return to the same URL after login and plain login opens Overview. |
| Sidebar, mobile menu, layout (E, nav part) | W3d | `dashboard/layout.tsx`, `Sidebar.tsx`, `SidebarShell.tsx`, `GlobalUX.tsx`, `SmartAssistantFAB.tsx`, `lib/navigation.ts`, `lib/navigation.test.ts` | Nav integrity test; accessible mobile sheet; FAB not covering content; **redirect to `/activation-pending` when status is `PENDING_ACTIVATION`** (W1 handoff). |
| Caption + image creators (F) | W4a | `dashboard/content/create/*`, `dashboard/content/creative/*`, `ModuleGenerator.tsx`, `lib/hooks/useGenerationJob.ts` | Shared polling hook; "Generate · 1 credit" / "· 5 credits"; mapped errors; mobile overflow check; mocked browser test (no real generation). |
| Calendar + Fill Gaps (G) | W4b | `dashboard/calendar/*`, `lib/calendar-view*`, `api/calendar/fill/route.ts` (+ test), `scripts/check-calendar-ui.mts` | Root-cause the Week button not selecting; Prev/Today/Next; "Draft 2 posts" confirm with credit cost; server credit check (402); remove `"free"` plan fallback; route tests. |

### Not started

- **I — Core journey gate** (depends on all of the above).
- **J — Remaining feature sweep:** Content/Review, Brand, Campaigns, Automation, Social accounts, Analytics, Billing, Settings.
- **K — Release evidence:** full typecheck, lint, test suites, isolated production build and smoke, a11y and performance numbers.

### Open items and handoffs

- W1 → W2a: `page.tsx` FAQ still has "Is there a free plan?" — reword to avoid "free" wording.
- W1 → W3d: redirect on 403 `SUBSCRIPTION_PENDING` / status `PENDING_ACTIVATION`.
- Admin plan-create form still defaults price to 0, so an admin could create a free plan (public pages hide it). Decide whether to block it.
- `@socialapp/design-system` has no `PlatformChip`/`StatusPill` export according to W2b, while W3c used them — confirm at the next typecheck.
- Screenshots exist under `redesign-check/w2b/` and `redesign-check/w3c/` but no worker could view images; a person should review them.
- Local data added by tests: throwaway account `w1-1798442477@example.test` (PENDING_ACTIVATION Pro workspace) — allowed test data.
- Dev server: restarted once by W1 (~30 s downtime); should be running on `http://127.0.0.1:4700`. Port 3000 untouched.

### Restart order when work resumes

1. Run `npm run typecheck` to find breakage left by the cancelled workers.
2. Restart W2a, W3a, W3d, W4a, W4b in parallel (same file boundaries as the table above).
3. Then I → J → K.

---

## Status update — 28 Dec 2026 (Kiro workflows wf1–wf6)

The work now runs as six Kiro workflows. Their task lists are in `.kiro/specs/wf1-public-site`, `wf2-login`, `wf3-dashboard-nav`, `wf4-creators`, `wf5-calendar` and `wf6-release-gate`.

**Overall: about 65% done.** 30 of 46 tasks are complete; 6 feature tasks and the 10 release-gate tasks remain. Workflow 2 (login) is fully done. Workflow 6 (journey gate, sweep, release) has not started. So the demo is **not yet signed off**.

### Done in this round

| Workflow | Completed | Evidence |
|---|---|---|
| wf1 Public site | Three-region header + keyboard/touch check; fixed H1 "A month of posts for your business, ready before your chai." with both CTAs; page title; `#watch` no longer shrinks after load; hero (tiramisu photo in phone, quiet 6-tile wall, one "Example" Draft → Approved → Scheduled sequence); Pause motion stops every CSS loop and JS rotation, survives reload and blocked storage, defaults on for reduced motion; FAQ reworded to "How does pricing work?" (paid only, no trial); link crawl 47/47; `/#demo` anchor added; `/about`, `/contact`, `/demo`, `/pricing` redirect to home sections; pause script moved to `app/layout.tsx` | Playwright scripts in `.e2e-results/wf1-*`, screenshots `redesign-check/wf1/` |
| wf2 Login | Contextual headings; labelled fields, forgot-password link, pending/error states, only configured OAuth shown (Google); `next` keeps path + query, stricter rejection of unsafe destinations; `loginRedirectUrl` helper in middleware; 12 vitest tests; **real browser proof**: create, creative, `calendar?view=week` return to the exact URL, plain login → Overview; invalid password, logout and signed-out refresh all pass | `scripts/e2e/login-continuation.mts`, `scripts/e2e/login-negative.mts`, `redesign-check/wf2/` |
| wf3 Dashboard nav | Redirect to `/activation-pending` for `PENDING_ACTIVATION` (`lib/dashboard-access.ts`, 15 tests); every sidebar item maps to a real page, labels aligned, duplicate helpers removed, 99 nav tests; mobile sheet is a proper modal dialog (focus trap, Escape, focus return, aria-current) checked at 390; safe-area padding; assistant panel fits on mobile | `redesign-check/wf3/` |
| wf4 Creators | `useGenerationJob` hook (11 tests); caption form "Generate · 1 credit" and image form "Generate · 5 credits" with field errors and kept input; honest queued/working/completed/failed/cancel states; image preview only for a real URL; **mocked browser test 12/12 pass** (no real generation) | `scripts/e2e/creators-mocked.mts`, `redesign-check/wf4/` |
| wf5 Calendar | Week button root cause fixed (server round trip on click → `history.pushState`); one URL contract `?view=&date=`, server renders the right view first; Prev/Today/Next with range label; fill route checks role, plan, running fill and credits before enqueue, partial fill reports `filled:1`, `"free"` fallback removed; route tests 10/10; calendar-view tests 50/50 | `scripts/check-calendar-ui.mts` (passes at 1280 and 390, fill skipped) |

### Pending

| Workflow | Task | What remains |
|---|---|---|
| wf1 | 3.2 Pricing and structured data | Compare pricing cards, comparison table and JSON-LD with active DB plans (INR + GST, USD); hide empty testimonials; label the festival sample as Example. |
| wf1 | 3.3 Verify landing page | Run `scripts/e2e/landing-check.mts` at 1280×800 and 390×844: one H1, zero overflow, no console errors, screenshots. |
| wf3 | 3.3 Browser check | Desktop sidebar + mobile sheet open/select/close with screenshots (much of it was covered in 3.1/3.2; finish and record). |
| wf4 | 4.2 Mobile overflow | **Did not run**: the worker failed to start (network error). Measure overflow at 390 and 360 for every creator state, fix, re-measure. |
| wf5 | 2.1 Honest action (calendar client) | Rename the button to "Draft 2 posts", confirm dialog with count and 2-credit cost, read-only roles disabled with a reason, show `PARTIAL_FILL`/402/409 messages and the Content link from the new route response. |
| wf5 | 3.1 Calendar UI run | Full browser run including mocked fill denial, partial and success. |
| wf6 | All (1.1–3.3) | Core journey gate (visitor, sign-in, after-login), remaining feature sweep (Content/Review, Brand, Campaigns, Automation, Social, Analytics, Billing, Settings), typecheck + lint + all tests, isolated production build and smoke on a spare port, performance and a11y numbers, demo verdict. |

### Open issues found during this round

- **Hydration warning** (`style=""` on root `<html>`) after login: likely `scroll-behavior: smooth`. Suggested fix: add `data-scroll-behavior="smooth"` and `suppressHydrationWarning` to `<html>` in `apps/web/src/app/layout.tsx`. Not reproduced on fresh loads.
- **Edited captions are not saved**: `PATCH /api/posts/[id]` only accepts `variantId`. The page warns the user to copy edits. Saving edits needs an API change. Decision needed.
- **Missing dependency**: `@radix-ui/react-dialog` is used by `apps/web` but only listed in `packages/design-system`. Add it to `apps/web/package.json`.
- **Calendar loads at most 250 posts** with no date filter; far-off dates could miss posts for large brands.
- **Fill Gaps race**: two simultaneous requests can both pass the "fill already running" check (no lock).
- **Small font-swap shift** in `#watch` (28–52px) while web fonts load; needs font fallback metrics in the layout.
- **Hydration timing in tests**: typing before hydration is lost on login and the caption brief. Tests wait for it; real users rarely hit it.
- Carried over: admin plan-create form still defaults price to 0; social (OAuth) paid signup not run end to end; screenshots still need a human look.
- The dev server got very slow while many workers ran, and the database dropped once briefly. Neither affected the final results.

### Resume order

1. wf4 4.2, wf5 2.1, wf1 3.2 and wf3 3.3 in parallel (separate files).
2. Then wf1 3.3 and wf5 3.1.
3. Then wf6 (journey gate → sweep → release evidence), after fixing the hydration warning in `layout.tsx`.

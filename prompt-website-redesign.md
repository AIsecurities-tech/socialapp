# Prompt: Rebuild the SocialApp public website with media (v2.1)

_Use this prompt with a coding agent working in the SocialApp monorepo. It is self-contained. Copy everything below the line._

---

## Role

You are a senior frontend engineer and visual designer working in the SocialApp monorepo (Next.js 15, React 18, Tailwind 3, Prisma, npm workspaces). You are rebuilding the **public landing page** in `apps/web` so it looks like a modern social media product: full of posts, reels, short video loops and real product footage, while staying fast, accessible and honest.

You also make the small product changes needed because **SocialApp now sells paid plans only** (no Free plan).

## Read first (in this order)

1. `WEBSITE_VISUAL_REDESIGN.md` (v2.1): the spec you are implementing. Sections, components, the inventory of existing features, media, pricing, budgets and the acceptance checklist. **Where the spec and the concept HTML differ, the spec wins.**
2. The design concept: `SocialApp Landing Concept.html` at the repo root (open it in a browser). Use it for layout, proportions, copy tone and motion intent. **Do not copy its CSS literally.** Rebuild it with the project's tokens and components. Ignore its Free plan, "Start free" buttons and 3-step How it works; the spec replaces them.
3. `UI_UX_REDESIGN_PLAN.md` §2 (tokens, typography, motion) and §5 (quality gates).
4. `packages/design-system/src/tokens.css`, `packages/design-system/tailwind.preset.ts` and `packages/design-system/src/index.ts`: the only allowed source of colours, radii, shadows and fonts.
5. The current landing page, in full: `apps/web/src/app/page.tsx` and every file in `apps/web/src/components/landing/`. Spec §3 maps each existing feature to its new place. Reuse the existing data (`AI_CAPABILITIES`, `FeatureShowcase` items, `HowItWorks` steps, `AudienceSelector` audiences, `PrinciplesGrid`, `IntegrationsShowcase` platforms, `PricingPlans` compare rows, FAQ) and rewrite the wording in owner language.
6. `packages/db/prisma/schema.prisma`: models `Plan`, `Subscription`, `Festival`, `Testimonial`, `FeatureFlag`, `SystemSetting`, `ContactRequest`, `ThemeSetting`.
7. Signup and provisioning: `apps/web/src/app/api/auth/signup/route.ts`, `apps/web/src/lib/oauth-account.ts`, `apps/web/src/app/api/auth/me/route.ts`, `apps/web/src/app/signup/*`.

## Hard rules

1. **Honesty.**
   - Every sample post or reel carries a visible "Example" tag.
   - Do not invent customer counts, usage figures, ratings, customer logos, testimonials, or features.
   - Remove every claim in spec §3.3, including the invented `AboutStats` figures (10M+ posts, 25k+ brands, 1.5M hours, 120+ countries) and the non-existent features in `DynamicOverview` (competitor intelligence, influencer tracking, A/B testing and others).
   - The only numbers allowed are facts about the product: prices, plan limits, credit costs, module, preset and platform counts.
   - Testimonials render only published rows, behind the `platform.landing_testimonials` flag, and the section is hidden when there are none.
2. **Paid plans only.**
   - Pricing shows only plans with `priceMonthlyCents > 0` (Starter, Pro, Premium).
   - No "free", "Start free", "free credits" or "no card" wording anywhere on the site.
   - Every plan button goes to `/signup?plan=<name>`.
   - JSON-LD uses a paid `AggregateOffer` in INR.
3. **Keep every existing feature.** Every row in spec §3.1 must exist on the new page or on `/about`, `/contact` or `/demo`. This includes:
   - the maintenance banner
   - the skip link
   - theme-driven site name and tagline
   - capability marquee and product facts
   - the 7-feature showcase, the 4 AI modules with presets, and the 5-step How it works with status rail
   - the audience selector
   - the Generation / Publishing platform toggle
   - the pricing cards ⇄ compare table
   - the contact and demo forms
   - the footer quick links
4. **Tokens only.** Use design-system Tailwind classes. No raw palette classes (`red-300`, `amber-400`…) and no hex literals in `.tsx`, except platform brand colours in a single `platform-colors.ts`. If a needed stop is missing, add it to both `tokens.css` and `tailwind.preset.ts`.
5. **Content is visible without JavaScript.** Server-render all text. Animations start from a visible state, and nothing waits at `opacity: 0` for an observer. No rotating headlines; only the small hero pill may change.
6. **Video, not GIF.** All loops are `<video muted autoPlay loop playsInline>` with WebM + MP4 sources and a poster. No `.gif` files.
7. **Motion control.** Provide a "Pause motion" toggle in the nav (WCAG 2.2.2) and honour `prefers-reduced-motion`. Under either, videos show their poster and CSS loops (post wall, marquee) stop.
8. **Data from the database.** Pricing and the compare table come from `Plan` (INR via `Intl.NumberFormat('en-IN')`, shown "+ GST"). The hero pill and festival section come from `Festival`. Platform publishing status comes from the app's readiness source, never hard-coded "Live". Keep the page statically rendered with `revalidate = 60`.
9. **No new heavy dependencies.** Allowed: `simple-icons` (platform marks). Use Radix (already present) for Tabs and Dialog. No framer-motion, no Lottie in this pass.
10. **No destructive database operations.** No `prisma db push`, no `migrate reset`, and do not delete the `FREE` plan row (existing workspaces may use it). Schema changes, if any, are additive migrations.
11. **Don't break other routes.** `/login`, `/dashboard/*` and the admin app must keep working. `npm run typecheck`, `npm run lint` and `npm run build:web` must pass.

## Deliverables

1. New components in `apps/web/src/components/landing/v2/` (names and roles in spec §5):
   - `MaintenanceBanner`, `MotionProvider`, `PauseMotionToggle`, `LoopVideo`, `PostTile`
   - `HeroPill`, `PhoneReel`, `PostWall`, `FloatingStatusCard`
   - `PlatformStrip` (with product facts and the marquee)
   - `ComposerLoop`, `TourVideo`, `FeatureTabs`, `IndustryGallery`, `ModuleCards`
   - `HowItWorksSteps`, `StatusRail`, `FestivalStrip`, `AudienceTabs`, `TestimonialCarousel`
   - `TrustSection`, `PlatformStatusTable`, `PricingPlans`, `Faq`, `FinalCta`, `SiteFooter`
   - `platform-colors.ts`, `media-manifest.ts`
2. A rewritten `apps/web/src/app/page.tsx` with rows 0–16 in the order of spec §4. It keeps the skip link, JSON-LD (paid `AggregateOffer`, plus `FAQPage`) and `revalidate = 60`.
3. New routes `apps/web/src/app/about/page.tsx`, `contact/page.tsx` and `demo/page.tsx`:
   - `/about` has the full principles and no invented statistics.
   - `/contact` and `/demo` reuse `ContactRequestForm` with types `CONTACT` and `DEMO`.
   - `sitemap.ts` lists all three.
4. Anchor redirects for every old anchor listed in spec §4. Use a small client script on `/`, because hashes never reach the server.
5. Paid-only product changes (spec §10):
   - signup reads and validates `plan` (paid plans only), with a plan picker pre-selected from `?plan=`
   - social sign-in carries the chosen plan through the flow cookie
   - `auth/me` falls back to "No plan"
   - no workspace is ever subscribed to `FREE` again
   - until Stripe keys exist: create the subscription in a pending state, grant no credits, create a `ContactRequest` of type `DEMO`, and show "Your workspace is reserved. Our team will contact you to activate it."
6. Placeholder media under `apps/web/public/media/landing/` so the page renders before real footage exists:
   - generated posters (token-colour gradients with an "Example" label)
   - **no** fake screenshots of features that don't exist
   - every placeholder path listed in `media-manifest.ts` with `isPlaceholder: true`
7. `scripts/optimise-media.mts`: converts masters in `media/landing/**/src/` to AVIF/WebP images and WebM/MP4 video, using `sharp` and system `ffmpeg`. Fail with a clear message if `ffmpeg` is missing.
8. Playwright tests in `tests/landing-v2.spec.ts`:
   - hero visible above the fold at 1280×800 and 390×844
   - every tab set (features, examples, audience, platforms, pricing view) switches with the keyboard
   - Pause motion pauses every `<video>` and the marquee, and persists after reload
   - reduced-motion emulation shows posters
   - testimonials hidden when the table is empty or the flag is off
   - the maintenance banner shows when its flag is on
   - the page contains no "free" wording, and pricing lists exactly the paid plans
   - signup with `?plan=pro` creates a Pro (pending) subscription; signup without a plan or with `FREE` is refused
   - `/contact` and `/demo` submissions create `ContactRequest` rows
   - an `@axe-core/playwright` scan with 0 serious or critical violations
   - visual snapshots in light and dark
9. Cleanup:
   - Remove the landing components that are no longer imported (`FeatureFrames`, `DynamicOverview`, `DynamicHeroText`, `HeroLifecycle` and others).
   - Confirm with a grep before deleting, and list what you removed.

## Build order

1. Remove the §3.3 claims from the current page first, as a separate commit, so nothing false stays live while the rebuild is in progress.
2. `MotionProvider`, `LoopVideo`, `PostTile`, `media-manifest.ts` and placeholder media.
3. Rows 0–3: maintenance banner, nav (with `PauseMotionToggle`), hero (`HeroPill`, `PhoneReel`, `PostWall`, floating cards), `PlatformStrip`.
4. Row 4: `ComposerLoop` (use the state-driven CSS version from the concept until `demo/composer.webm` exists; the finished state is the resting state) and `TourVideo`.
5. Rows 5–7: `FeatureTabs`, `IndustryGallery` (hash deep-link `#examples-<slug>`), `ModuleCards`.
6. Rows 8–12: How it works with `StatusRail`, `FestivalStrip`, `AudienceTabs`, `TestimonialCarousel`, `TrustSection` with `PlatformStatusTable`.
7. Rows 13–16: `PricingPlans` (paid only, cards ⇄ compare), `Faq`, `FinalCta`, `SiteFooter`.
8. `/about`, `/contact`, `/demo`, anchor redirects, sitemap, JSON-LD.
9. Paid-only signup and provisioning changes.
10. Tests, budgets, cleanup.

After each step, run `npm run typecheck --workspace=apps/web` and fix errors before moving on.

## Visual details to match the concept

- **Hero:**
  - Background: `primary-950` band with two soft radial glows and a 48 px grid masked to fade out.
  - H1: Sora 600, `clamp(38px, 5.6vw, 64px)`, line-height 1.04, tracking −0.025em. The second clause uses an amber gradient text fill.
  - Phone: 290×590 with a 44 px radius. Story progress bars across the top. Bottom gradient scrim for the caption.
  - Post wall: 3 columns rotated −8° at 50 % opacity, moving at different speeds (38 s / 46 s reversed / 52 s).
- **Cards and tiles:** 4:5 tiles with a 14 px radius. Overlay title on a bottom scrim. "Example" tag top-left at 10 px, uppercase, letter-spaced.
- **Sections:** 96 px vertical padding on desktop, 64 px on mobile. Headings use an eyebrow (amber, 12 px, uppercase, 0.12em) and an H2 of `clamp(28px, 4vw, 40px)`. Body copy is 18 px muted, max 640 px.
- **Feature tabs:** tab list on the left (icon, name, one line) on desktop, horizontal scroll chips on mobile. The active tab's loop sits on the right in a browser frame.
- **Festival section:** dark indigo band. List rows with a big date numeral. The active row has an amber tint and border. Two feature tiles, the second offset 40 px down.
- **Calendar (feature tab "Calendar"):** 7-column grid, chips with a 3 px left border in the platform colour and a 26 px thumbnail. The festival day is tinted amber. One chip loops a drag from Tuesday to Thursday over 7 s.
- **Pricing:** 3 columns (1 on mobile). Pro is highlighted with a 2 px primary border and an amber "Most popular" badge. Prices are tabular figures with "+ GST". A "Plan cards / Compare all" toggle sits above.
- **Dark mode:** follow the semantic tokens. Hero, festival and final CTA bands stay dark in both themes.

## Budgets (check on a production build: `npm run build:web && npm run start:web`)

- Mobile LCP ≤ 2.0 s, CLS ≤ 0.05, landing JS ≤ 100 KB gzip, home HTML ≤ 100 KB.
- No video bytes are requested before its section is within 200 px of the viewport. Show posters only when `saveData` is on.
- Lighthouse mobile: Performance ≥ 90, Accessibility 100, SEO 100.

## Report back with

1. The files you created, changed and deleted.
2. A checklist of spec §3.1 rows, each marked with where it now lives.
3. Screenshots at 390 and 1280 wide, light and dark, of the hero, feature tabs, gallery and pricing, from a production build. The Next.js dev badge must not appear.
4. Lighthouse scores and the measured page weight.
5. The list of media still on placeholders (from `media-manifest.ts`), so the team knows what to record or generate next.
6. Which of the spec §10 open decisions you assumed (trial, activation method, existing Free workspaces).
7. Anything in the spec you could not do, and why.

# SocialApp Website: Visual and Media Redesign (v2.1)

_Written: 2026-11-16 · Scope: public website in `apps/web` (`/`, plus new `/about`, `/contact`, `/demo`)_
_Supersedes REQ-140 to REQ-142 in `UI_UX_REDESIGN_PLAN.md` §3.15. The rest of that plan stands._
_Design concept (reviewed): [SocialApp Landing Concept.html](SocialApp%20Landing%20Concept.html) (open in any browser)_

### What changed in v2.1

1. **Paid plans only.** There is no Free plan. Pricing shows Starter, Pro and Premium. Every "Start free" call to action is replaced (§9), and the signup flow changes to match (§10).
2. **Existing features carried over.** v2 left out several working parts of the current landing page. §3 lists every existing feature and where it lands in the new page. §4 adds the sections that were missing.
3. **Invented claims removed.** The current page shows statistics and features that are not real. §3.3 lists them; they must not reach the new page.

**Where the concept HTML and this document differ, this document wins.** The concept still shows a Free plan, "Start free: 50 credits", "No card for the Free plan", a 3-step How it works, and no feature showcase, AI modules, audience selector or trust section.

---

## 1. Why change the look

SocialApp sells social media posts, but today's landing page shows almost none. It has 17 text-heavy sections, abstract SVG diagrams and no photos, video or motion that looks like a feed. A visitor has to imagine the output.

**The new idea: the page is built out of the thing the product makes.** Posts, reels, stories and a calendar full of them appear in every section, so the visitor sees the result before reading about it.

### Goals

| Goal | Measure |
|---|---|
| The visitor sees real output in the first screen | Hero shows a playing reel plus 3 status cards, above the fold at 1280×800 and 390×844 |
| The visitor sees their own industry | Industry gallery with 6 industries × 6 posts |
| Show the product working, not described | A 12–16 s composer loop, a 90 s narrated tour, and a short loop per feature |
| Keep everything the current page explains | Every feature in §3.1 appears on the new page or on `/about`, `/contact` or `/demo` |
| Turn visitors into paying customers | Every CTA leads to choosing a paid plan or booking a demo |
| Stay fast despite media | Mobile LCP ≤ 2.0 s, total media on first load ≤ 600 KB |
| Stay honest | Every sample post is labelled "Example". No invented customer counts, usage figures, testimonials or features |

### Non-goals

- Client portal and admin redesign (covered by `UI_UX_REDESIGN_PLAN.md`).
- Building a real video renderer. Video here means recorded product footage and short loops.

---

## 2. Visual direction

Keep the brand: indigo `primary-700 #2D3079` / `primary-950 #0F113D`, amber `accent-600 #D97706`, Sora for headings, Inter for body text. All values come from `packages/design-system/src/tokens.css`. Site name and tagline keep coming from the admin theme (`ThemeSetting`). The changes are in treatment:

| Area | Before | After |
|---|---|---|
| Hero | Rotating headline (`DynamicHeroText`) and an abstract lifecycle diagram (`HeroLifecycle`) | One fixed headline. Deep indigo band with a faint grid. On the right, a phone plays a 3-clip reel. Behind it, a tilted wall of posts scrolls slowly. Floating cards show "3 caption variants", "Approved by Priya" and "Scheduled · Fri 7:00 pm" |
| Imagery | Inline SVG schematics (`FeatureFrames`) | Real photos and generated post images, 4:5 tiles with a soft radial colour wash per industry |
| Proof | Feature lists | Short muted video loops of the real product (composer, calendar drag, approvals, brand brain, automation, analytics) |
| Colour | Mostly white and indigo | Content brings the colour (food reds, café browns, salon violets). Chrome stays neutral |
| Sections | 17, mostly text | 16 media-led sections (§4); About, Contact and Demo get their own pages |
| Copy | System-centred ("server-enforced states") | Owner-centred ("You approve every post before it goes out") |
| Regional angle | Hidden in the festival module | A dedicated Festival section using the Indian calendar |

### Motion rules

1. **One hero moment.** The reel plays and the wall drifts. Everything else moves only on hover or while in view.
2. **Use video, not GIF.** Use MP4 (H.264) plus WebM (VP9 or AV1), `muted autoplay loop playsinline`. GIFs are 5–10× larger and look worse. "GIF-style" means short silent loops.
3. **Play only when visible.** IntersectionObserver plays each loop in view and pauses it out of view. `preload="none"` below the fold.
4. **Visitors can pause motion** (WCAG 2.2.2). A "Pause motion" toggle sits in the nav. It stops every loop, the post wall and the capability marquee, and remembers the choice in `localStorage`.
5. **Reduced motion** shows the poster frame of each video and a static wall. Content is never hidden waiting for an animation (this also fixes the current `Reveal` behaviour).
6. **No rotating headlines.** Text that changes on its own hurts reading, screen readers and LCP. Rotation is allowed only in the small hero pill (§4, row 2).
7. **Easing:** `cubic-bezier(.22,1,.36,1)`, 200–600 ms for UI. Loops run 4–16 s.

---

## 3. Existing features: carry over, redesign or drop

Inventory of the current landing page (`apps/web/src/app/page.tsx` and `apps/web/src/components/landing/*`).

### 3.1 Carry over (redesigned)

| Existing feature | Today | In v2.1 |
|---|---|---|
| Maintenance banner | `platform.maintenance_banner` flag + `platform.maintenance_message` setting | Unchanged logic, restyled as a slim amber bar above the nav |
| Skip link | "Skip to main content" | Kept |
| JSON-LD `SoftwareApplication` | `offers.price: "0"` | Kept, but `offers` becomes an `AggregateOffer` with `lowPrice` / `highPrice` from the `Plan` table in INR (paid only) |
| Theme-driven name and tagline | `ThemeSetting.siteName` / `tagline` | Kept in nav, metadata and footer |
| Nav: Sign in, Create account | Text links | Sign in, **Book a demo** (secondary), **See plans** (primary), Pause motion |
| Hero pill (`DynamicHeroPill`) | Rotates 10 phrases | One pill. It shows the next festival from the `Festival` table ("Uttarayan templates are ready"), and falls back to a fixed line |
| Hero checklist | Image generation, Calendar, Approval, Automation | Three owner-facing checks (§9) |
| Capability marquee (`CapabilityMarquee`) | Scrolling list of capabilities | Kept as a thin band under the platform strip. Stops under Pause motion |
| Product-fact stats (`AnimatedStats`) | 4 modules, 40+ presets, 7 platforms, 5 workflow states, with count-up | Kept. These are true facts about the product. Shown in the platform strip band. Count-up only on first view |
| Trust strip (`TrustStrip`) | AI providers + security notes | Merged into the Trust and control section (§4, row 12) |
| Feature showcase (`FeatureShowcase`) | 7 features with SVG frames: Caption & copy, Image generation, Calendar, Review & approval, Brand Brain, Automation recipes, Analytics | Kept as a 7-tab section. Each tab gets a short video loop or screenshot instead of an SVG frame |
| Supporting features | Structured content, Reels & video assets, Content library, Credits ledger, Client audit trail, Team roles | Structured content and Reels go into the AI modules section. Library, ledger, audit trail and roles go into Trust and control |
| AI capabilities (4 modules) | Copy & Content (10 presets), Visual Content (8), Video (7), Structured Content (4) | Kept as 4 module cards. Each shows 3 example tiles and its preset chips |
| How it works (`HowItWorks`) | 5 steps: Describe the business, Pick a module, Generate, Review, Schedule | Kept with all 5 steps, each with a small looping visual |
| Content workflow (`WorkflowRail`) | 5 stages: Draft, Review, Approved, Scheduled, Published | Folded into How it works as the status rail under the steps |
| Integrations (`IntegrationsShowcase`) | 7 platforms (Instagram, Facebook, LinkedIn, X, TikTok, Pinterest, Google Business) with a Generation / Publishing toggle and per-platform notes | Kept inside Trust and control as "Where you can post". Publishing status comes from the same readiness source the app uses; it never hard-codes "Live" |
| Audience selector (`AudienceSelector`) | Owner-operators, Small marketing teams, Agencies | Kept as "Who it's for", with a recommended plan per audience |
| Principles (`PrinciplesGrid`) | It drafts, you decide · Nothing is simulated · Everything is traceable · Gaps are labelled | Kept. Short version in Trust and control, full version on `/about` |
| Integrity section | Tenant boundary, Provider integrity, Publishing honesty | Moved to `/about#principles` in owner language |
| Pricing (`PricingPlans`) | Plan cards ⇄ "Compare all" table toggle, 9 compared limits | Kept with both views, paid plans only (§9) |
| Testimonials (`TestimonialCarousel`) | DB-backed, `platform.landing_testimonials` flag, max 6 | Kept. Adds an optional photo and a feed clip. Hidden when none are published or the flag is off |
| FAQ | 5 questions | Kept and rewritten in owner language, plus questions about plans and payment (§9) |
| Contact form (`ContactRequestForm`, type `CONTACT`) | `#contact` on the home page | `/contact`. Same form and API |
| Book demo form (type `DEMO`) | `#book-demo` on the home page | `/demo`. Same form and API. Now the main path for visitors not ready to pay |
| About (`AboutUs`) | Hero, audience, principles, values, stats | `/about` |
| Footer | 4 columns + 10 quick links | Kept: Product, Company, Resources, Account columns. Quick links updated to the new anchors and routes |
| `sitemap.ts`, `robots.ts` | Home only | Add `/about`, `/contact`, `/demo` |

### 3.2 Replaced

| Existing | Replaced by | Why |
|---|---|---|
| `DynamicHeroText` (7 rotating headline pairs) | One fixed H1 | Rotation hurts reading and LCP. Several rotating lines over-promise (§3.3) |
| `HeroLifecycle` diagram | `PhoneReel` + `PostWall` | Shows output instead of a process diagram |
| `FeatureFrames` (7 SVG schematics) | Video loops and screenshots per feature | Real product footage |
| `Reveal` (starts at `opacity: 0`) | Visible-by-default reveal | Content must be readable without JavaScript |

### 3.3 Dropped: claims that are not true

These are on the current page today. They must not appear on the new page, and should be removed from the current page now.

| Where | Claim | Problem |
|---|---|---|
| `AboutUs.tsx` `AboutStats` (lines 276–279) | "10M+ posts generated", "25k+ active brands", "1.5M hours saved", "120+ countries" | Invented figures. Nothing in the database supports them |
| `DynamicOverview.tsx` | "Actionable competitor intelligence", "Influencer and ambassador campaign tracking", "Dynamic A/B testing", "Dynamic localization for global franchises", "Seamless integration with your tech stack", "zero hallucinations" | Features that do not exist, or promises that cannot be kept |
| `DynamicHeroText.tsx` | "Generate thousands of posts", "Twitter threads, LinkedIn articles … TikTok scripts" from one message | Over-promises current output |
| `AboutUs.tsx` `AboutValues` | Duplicates the principles with vaguer wording | Merged into the principles |

---

## 4. Page structure (in reading order)

| # | Section | Anchor | What it shows | Media |
|---|---|---|---|---|
| 0 | Maintenance banner | — | Only when the flag is on | — |
| 1 | Nav | — | Logo, Product, Features, Examples, Pricing, FAQ, Sign in, **Book a demo**, **See plans**, Pause motion | — |
| 2 | Hero | `#top` | Festival pill, H1, subline, 2 CTAs, 3 checks | Phone reel (3 × 4 s vertical clips), scrolling post wall, 3 floating cards |
| 3 | Platform strip + facts | — | "Formats sized for every channel you use", 7 platform marks, the 4 product facts, capability marquee | `simple-icons` marks |
| 4 | Watch it work | `#watch` | Composer loop (brief → generating → 3 variants with brand scores → Instagram preview) and the 90 s tour card | 1 screen-recording loop, 1 tour video with captions |
| 5 | Feature showcase | `#features` | 7 tabs: Captions & copy · Images · Calendar · Review & approval · Brand Brain · Automation · Analytics. Each tab has a title, 2–3 lines, 3 bullet points and a loop | 7 loops or screenshots. The calendar tab uses the drag-to-reschedule loop from the concept |
| 6 | Industry gallery | `#examples` | Tabs: Restaurant, Café, Salon, Fitness, Boutique, Real estate. 6 tiles each, one tall | 36 images (4:5), lazy-loaded per tab |
| 7 | AI modules | `#modules` | 4 cards: Copy & Content, Visual Content, Video (scripts, hooks, shot lists; no rendered video), Structured Content (carousels). Each shows 3 example tiles and its preset chips | 12 images |
| 8 | How it works | `#how-it-works` | 5 steps: Describe your business → Pick a module → Generate → Review → Schedule. Below them, the status rail Draft → Review → Approved → Scheduled → Published | 5 short loops (≤ 4 s) or CSS animations |
| 9 | Festival calendar | `#festivals` | The next 4 festivals from the `Festival` table with draft status, and two example festival posts | 2 images, kite or diya micro-animation |
| 10 | Who it's for | `#who` | Owner-operators · Small marketing teams · Agencies. Each shows what they get and a recommended plan | 1 image or loop per audience |
| 11 | Testimonials | `#customers` | Published testimonials only, each with an optional photo and a 6 s feed clip. **Hidden when none are published or the flag is off** | Photos and optional clips |
| 12 | Trust and control | `#trust` | Four short principles. Approval before posting. Audit trail of who did what. Team roles (owner, admin, editor, viewer). Credits ledger. Provider keys never reach the browser. "Where you can post" table with the Generation / Publishing toggle per platform | Small screenshots (audit trail, roles) |
| 13 | Pricing | `#pricing` | Starter / Pro / Premium from the `Plan` table. Plan cards ⇄ Compare all table | — |
| 14 | FAQ | `#faq` | 8 questions (§9) | — |
| 15 | Final CTA | — | "Plan next month's posts this afternoon", See plans + Book a demo, tilted collage of 6 posts | 6 images (reused) |
| 16 | Footer | — | Product, Company, Resources, Account columns. Contact, Book a demo, About, Privacy, Terms, Sign in | — |

New pages:
- `/about`: story, audiences, the full principles including tenant boundary, provider integrity and publishing honesty. No invented statistics.
- `/contact`: `ContactRequestForm` type `CONTACT`.
- `/demo`: `ContactRequestForm` type `DEMO`, with a short "What you'll see in the demo" list and the tour video.

Old anchors redirect: `/#contact` → `/contact`, `/#book-demo` → `/demo`, `/#about` → `/about`, `/#overview` → `/#watch`, `/#integrations` → `/#trust`, `/#ai-capabilities` → `/#modules`, `/#content-workflow` → `/#how-it-works`, `/#integrity` → `/about#principles`.

---

## 5. Components to build

All live in `apps/web/src/components/landing/v2/`. They use design-system tokens only: no raw palette classes and no hex values, except the fixed platform colours in `platform-colors.ts`.

| Component | Role | Notes |
|---|---|---|
| `MaintenanceBanner` | Row 0 | Server component. Same flag and setting as today |
| `MotionProvider` + `PauseMotionToggle` | Global pause | Context with `paused` state, persisted in `localStorage` inside try/catch. Sets `data-motion="paused"` on `<html>` so CSS loops stop too |
| `LoopVideo` | Every silent loop | Props: `sources[]`, `poster`, `label`, `aspectRatio`. Renders `muted loop playsInline`. IntersectionObserver play and pause. Shows the poster under reduced motion or Pause motion. Has `aria-label`, and `aria-hidden` when purely decorative |
| `HeroPill` | Festival pill | Server component reading the next `Festival` row |
| `PhoneReel` | Hero phone | 3 `LoopVideo` clips crossfading, story progress bars, handle, caption overlay, an "Example" tag |
| `PostWall` | Hero background | 3 columns of `PostTile`, CSS `translateY` loop, `aria-hidden`, about 50 % opacity, lazy images |
| `FloatingStatusCard` | Hero cards | Icon, title and meta. Gentle bob animation |
| `PostTile` | Shared 4:5 tile | `next/image`, optional overlay title, format label and "Example" tag. Has a `tall` variant |
| `PlatformStrip` | Row 3 | `simple-icons` marks with names, plus `ProductFacts` (count-up) and the existing `CapabilityMarquee` restyled |
| `ComposerLoop` | Row 4 | Phase 1: an MP4 screen recording. Fallback: the state-driven CSS version from the concept |
| `TourVideo` | Row 4 | Poster with a play button. Opens a `Modal` with `<video controls>`, captions `.vtt` and a transcript link. Not autoplay |
| `FeatureTabs` | Row 5 | Radix Tabs (keyboard arrows). Only the active tab's media loads. Content from the existing `FeatureShowcase` data, rewritten |
| `IndustryGallery` | Row 6 | Radix Tabs. The URL hash `#examples-salon` selects a tab. Images load only for the active tab |
| `ModuleCards` | Row 7 | 4 cards from the existing `AI_CAPABILITIES` data. Preset chips collapse to 6 with a "+n more" button |
| `HowItWorksSteps` + `StatusRail` | Row 8 | 5 steps from the existing `HowItWorks` data. Status rail reuses `StatusPill` from the design system |
| `FestivalStrip` | Row 9 | Server component reading upcoming `Festival` rows. A two-tile feature on the right |
| `AudienceTabs` | Row 10 | From the existing `AudienceSelector` data, with a recommended plan per audience |
| `TestimonialCarousel` | Row 11 | Existing data loading and flag. Renders nothing when there are no rows |
| `TrustSection` + `PlatformStatusTable` | Row 12 | Principles, controls, and the existing Generation / Publishing toggle |
| `PricingPlans` | Row 13 | Reads paid `Plan` rows (`priceMonthlyCents > 0`), formats INR with `Intl.NumberFormat('en-IN')`, cards ⇄ compare table |
| `Faq` | Row 14 | Native `<details>`, FAQPage JSON-LD |
| `FinalCta` | Row 15 | Collage of `PostTile`s |
| `SiteFooter` | Row 16 | 4 columns, shared with `/about`, `/contact`, `/demo` |

---

## 6. Media production

### 6.1 What to produce

| Asset | Count | Spec | Source |
|---|---|---|---|
| Hero reel clips | 3 | 1080×1920, 4 s each, ≤ 350 KB each (WebM AV1) plus an MP4 fallback, no audio | Generated posts from the demo workspace, animated with a slow Ken Burns zoom and caption reveal (After Effects, CapCut or Remotion) |
| Hero poster | 1 | 580×1180 AVIF + WebP, ≤ 60 KB | First frame of clip 1 |
| Post wall tiles | 12 | 300×375 AVIF, ≤ 18 KB each | Reuse gallery images at a smaller size |
| Composer loop | 1 | 1280×800, 12–16 s, ≤ 1.2 MB WebM, ≤ 1.8 MB MP4 | Screen recording of the real composer on the seeded workspace with the mock provider, cursor smoothed, UI zoomed 110 % |
| Feature loops | 7 | 1280×800, 5–8 s, ≤ 800 KB each | Screen recordings: caption variants, image generation, calendar drag, approval queue, Brand Brain, automation recipe, analytics charts. Only screens that exist in the app. A feature without a finished screen uses a static screenshot |
| Module example tiles | 12 | 800×1000 | Generated with each module's presets |
| Step loops | 5 | 640×400, ≤ 4 s, ≤ 250 KB each | Screen recordings, or keep the CSS versions |
| Audience visuals | 3 | 800×600 | Screenshots: single brand (owner), team approvals (team), brand switcher (agency) |
| Product tour | 1 | 1920×1080, 60–90 s, H.264 ≤ 12 MB, captions `.vtt`, transcript | Recorded walkthrough with voice-over. Burn in no text that needs translating |
| Industry gallery | 36 | 800×1000 master. Served by `next/image` at 400 and 800 widths, AVIF/WebP | **Option A (preferred):** generated by SocialApp's own image pipeline for 6 demo brands. **Option B:** licensed stock photos (Unsplash or Pexels licence) with SocialApp-style overlays. Never imply a real customer |
| Festival examples | 4–6 | 800×1000 | Generated with the festival module |
| Trust screenshots | 2 | 1200×800 | Audit trail and team roles screens |
| Testimonial photos | as published | 160×160, ≤ 15 KB | Provided by the customer, with written consent |
| OG / Twitter image | 2 | 1200×630 | Hero composition, regenerated |

### 6.2 Where media lives

```
apps/web/public/media/landing/
  hero/      reel-1.webm reel-1.mp4 reel-1.jpg …
  demo/      composer.webm composer.mp4 composer-poster.avif
  features/  captions.webm images.webm calendar-drag.webm approval.webm
             brand-brain.webm automation.webm analytics.webm (+ .mp4, posters)
  modules/   copy-01.jpg … structured-03.jpg
  steps/     describe.webm pick.webm generate.webm review.webm schedule.webm
  audience/  owner.jpg team.jpg agency.jpg
  trust/     audit-trail.png roles.png
  tour/      tour-1080.mp4 tour.en.vtt tour-poster.avif
  gallery/   restaurant-01.jpg … real-estate-06.jpg   (masters; next/image derives sizes)
  festival/  uttarayan-feed.jpg …
apps/web/src/components/landing/v2/media-manifest.ts   ← typed list: src, alt, section, format, isExample, isPlaceholder
```

- Masters stay below 300 KB. Run `sharp` in a `scripts/optimise-media.mts` step. Video is encoded with `ffmpeg` presets documented in that script.
- Move to S3 + CDN when the storage integration is live. The manifest keeps paths in one place.

### 6.3 Alt text and captions

- Every gallery and module image has alt text describing the post: "Example Instagram post: wood-fired pizza with the headline 'Wood-fired Fridays'".
- Decorative loops (post wall) are `aria-hidden`. Feature loops have a one-line `aria-label` describing what happens.
- The tour has English captions. Hindi and Gujarati caption files are a follow-up.

---

## 7. Performance budget

| Metric | Budget |
|---|---|
| LCP (mobile, 4G, Moto G Power profile) | ≤ 2.0 s. The LCP element is the H1 text, not the video |
| CLS | ≤ 0.05. Every media box has a fixed `aspect-ratio` |
| Total bytes before first interaction | ≤ 600 KB (HTML + CSS + JS + hero poster + first reel clip) |
| Landing JS | ≤ 100 KB gzip. Tabs (features, gallery, audience, platforms, pricing view), motion toggle, carousel and modal are the only client components |
| Home page HTML | ≤ 100 KB (down from about 150 KB). Inactive tab content is not server-rendered beyond its title |
| Video | No video downloads until its section is within 200 px of the viewport. On `navigator.connection.saveData` or 2G, show posters only |

---

## 8. Accessibility

- WCAG 2.2 AA throughout. Text on video and image overlays sits on a gradient scrim with contrast ≥ 4.5:1.
- The Pause motion control (2.2.2) is keyboard reachable from the nav.
- All tab sets follow the ARIA tabs pattern. The tour video opens in a focus-trapped `Modal` and closes with Esc.
- Status (calendar demo, status rail, platform table) is shown by icon and label, not colour alone.
- The skip link stays the first focusable element.
- Touch targets ≥ 44 px on mobile.

---

## 9. Pricing and copy (paid plans only)

### 9.1 Plans

| Plan | Price | Credits / month | Platforms | Brands | Users | Highlights |
|---|---|---:|---:|---:|---:|---|
| Starter | ₹1,999 / month | 200 | 3 | 1 | 2 | 60 text, 20 image generations |
| **Pro** (most popular) | ₹3,999 / month | 800 | 7 | 3 | 5 | Automation, 20 video assets |
| Premium | ₹5,999 / month | 3,000 | 7 | 10 | 20 | Advanced AI models, 100 video assets |

- Values come from the `Plan` table (figures above are the current seed). The page shows only plans with `priceMonthlyCents > 0`, so the Free plan never renders even before it is removed from the database.
- Prices are shown excluding GST, with "+ GST" next to each price.
- The Compare all table keeps today's 9 rows: monthly credits, text generations, image generations, video assets, brands, team members, platforms, automation recipes, advanced AI models.
- Each plan button goes to `/signup?plan=<name>`.

### 9.2 Calls to action

| Place | Primary | Secondary |
|---|---|---|
| Nav | See plans | Book a demo |
| Hero | See plans and pricing | Watch it work |
| Who it's for | Choose {recommended plan} | — |
| Pricing cards | Choose Starter / Choose Pro / Choose Premium | — |
| Final CTA | See plans | Book a demo |

"Start free", "50 free credits", "No card needed" and any other free wording must not appear anywhere on the site.

### 9.3 Hero copy

- Pill: "{Next festival} templates are ready" (from the `Festival` table)
- H1: "A month of posts for your business, ready before your chai."
- Sub: "SocialApp writes captions, designs images and plans your calendar in your brand's voice. You approve every post before it goes out."
- Checks: "Plans from ₹1,999 a month" · "Nothing posts without your approval" · "Built for Indian festivals and local businesses"

### 9.4 FAQ (owner language)

1. **Is there a free plan?** No. Every plan is paid monthly, starting at ₹1,999. Book a demo to see SocialApp with your own brand before you choose.
2. **Will it post anything without asking me?** No. Every post waits for your approval.
3. **What is a credit?** One credit writes one caption with its variants. An image costs five credits. Your plan's credits are added each month.
4. **Can I change plans later?** Yes, from Billing in your workspace. _(Confirm the downgrade and proration rules before launch.)_
5. **Can it use my own photos?** Yes. Upload them to your brand assets.
6. **Which platforms can it post to?** It writes and sizes content for 7 platforms. Direct posting is switched on per platform; the "Where you can post" table shows the current status.
7. **Is my data safe?** Each workspace is separate. AI provider keys stay on the server and are never sent to your browser. Every action is recorded in your audit trail.
8. **Which languages does it write in?** _(List only languages verified in the generator before launch.)_

### 9.5 Copy rules

- Write for the owner of a small business: plain words, short sentences, second person.
- Name outcomes ("a month of posts", "approve before it goes out"), not internals ("queued provider job").
- Use INR, IST and local references (chai, Uttarayan, Ahmedabad) where they fit.
- Numbers on the page must be facts about the product (prices, credit costs, plan limits, module and platform counts). Never invented usage or customer statistics.
- Do not name a language, platform or feature as available unless the app supports it today.

---

## 10. Product changes needed for paid-only

The website change alone is not enough: today every new account gets a Free plan.

| Where | Today | Change |
|---|---|---|
| `apps/web/src/app/api/auth/signup/route.ts:37` | Looks up the `FREE` plan and subscribes the new workspace to it | Read `plan` from the signup request, validate it against paid plans, and create the subscription in a pending-payment state |
| `apps/web/src/lib/oauth-account.ts:123` | Social sign-in provisions a `FREE` subscription and credit grant | Same as signup: carry the chosen plan through the OAuth flow cookie |
| `apps/web/src/app/api/auth/me/route.ts:26` | Falls back to `"FREE"` when there is no subscription | Fall back to "No plan" and route the user to plan selection |
| `apps/web/src/app/signup/*` | Account form only | Plan picker (pre-selected from `?plan=`) above the account form, with the price and "+ GST" |
| After signup | Straight to the dashboard | Payment step. Until Stripe keys are configured, show "Your workspace is reserved. Our team will contact you to activate it" and create a `ContactRequest` of type `DEMO`. No credits are granted before activation |
| `packages/db/seed.ts` | Seeds a `FREE` plan | Keep the row for existing workspaces, but mark it inactive or hidden. Do not delete it (no destructive migrations) |
| Admin → Plans | Shows all plans | Add an "Offered on website" switch per plan, if wanted |

### Open decisions

1. **Trial or guarantee.** Paid-only can still offer a refund window or a paid first month. The default in this spec is none.
2. **Activation before Stripe is live.** Manual activation by the team (default above) or invoice / UPI payment link.
3. **Existing Free workspaces.** Keep them as they are, or move them to Starter with notice.

---

## 11. Delivery plan

| Step | Work | Days |
|---|---|---:|
| 1 | Remove the invented claims in §3.3 from the current page right away | 0.5 |
| 2 | Approve this spec and copy. List the media to produce (§6.1) | 1 |
| 3 | Build `MotionProvider`, `LoopVideo`, `PostTile`, `media-manifest.ts` with placeholder images | 1 |
| 4 | Build rows 0–6 (banner, nav, hero, platform strip, watch, features, examples) with CSS fallbacks for missing media | 3.5 |
| 5 | Build rows 7–16. Move About / Contact / Demo to their own routes. Add anchor redirects, sitemap entries and JSON-LD | 3 |
| 6 | Paid-only product changes (§10) | 2 |
| 7 | Produce media: gallery and module images, feature and step recordings, reel clips, tour | 4–6 (in parallel with 3–6) |
| 8 | Wire real media, run `optimise-media`, check budgets with Lighthouse on a production build | 1 |
| 9 | Accessibility pass (axe, keyboard, NVDA), Playwright visual baselines at 390 and 1280, light and dark | 1 |
| 10 | Remove old landing components that are no longer used. Update `docs/status.md` | 0.5 |

About **3–3.5 weeks** including media production and the paid-only signup changes.

### Acceptance checklist

- [ ] Every row in §3.1 is present on the new page or on `/about`, `/contact`, `/demo`
- [ ] None of the claims in §3.3 appear anywhere on the site
- [ ] No "free" wording appears anywhere, and pricing shows only Starter, Pro and Premium
- [ ] JSON-LD offers show a paid `AggregateOffer` in INR
- [ ] A new signup (email or social) cannot end up on a Free plan
- [ ] At 1280×800 and 390×844, the hero shows the H1, both CTAs and the playing phone without scrolling
- [ ] With JavaScript disabled, every section's text is visible and every video shows its poster
- [ ] The Pause motion toggle stops all loops, the post wall and the marquee, and the choice persists across reloads
- [ ] With reduced motion on, no element animates and nothing is hidden
- [ ] Every sample post carries the "Example" tag. Testimonials are hidden when none are published or the flag is off
- [ ] The maintenance banner still appears when its flag is on
- [ ] Pricing reads from the `Plan` table, the hero pill and festival section from the `Festival` table
- [ ] Platform publishing status comes from the readiness source, not hard-coded text
- [ ] Contact and demo forms on `/contact` and `/demo` create `ContactRequest` rows as today
- [ ] Every old anchor in §4 redirects to its new place
- [ ] Lighthouse mobile: Performance ≥ 90, Accessibility 100, SEO 100, Best Practices ≥ 95
- [ ] The token check passes (no raw palette classes, no stray hex values)

# Requirements Document

**Project:** SocialApp Public Website Redesign (v2.1)

_Source design: [`WEBSITE_VISUAL_REDESIGN.md`](WEBSITE_VISUAL_REDESIGN.md) v2.1. Build brief: [`prompt-website-redesign.md`](prompt-website-redesign.md)._
_Scope: public website in `apps/web` (`/`, plus new `/about`, `/contact`, `/demo`) and the signup and provisioning changes needed because SocialApp now sells paid plans only._
_Where the concept HTML (`SocialApp Landing Concept.html`) and the design differ, the design wins. Section references (§) point to `WEBSITE_VISUAL_REDESIGN.md`._

Acceptance criteria use EARS wording: **WHEN** (event), **WHILE** (state), **IF** (unwanted condition), **WHERE** (optional feature), **THE SYSTEM SHALL** (response).

---

## Introduction

The current landing page is text-heavy and shows almost none of the posts SocialApp produces. The redesign builds the page out of the product's output (posts, reels, a calendar full of posts and real product footage) while keeping every feature the current page explains. It stays fast, accessible and honest. There is no Free plan any more, so pricing, calls to action and signup change to paid plans only.

### Out of scope

- Client portal and admin redesign (covered by `UI_UX_REDESIGN_PLAN.md`).
- A real video renderer. Video here means recorded product footage and short silent loops.
- Hindi and Gujarati caption files for the tour video (follow-up).
- Moving media to S3 and a CDN (after the storage integration is live).

## Glossary

| Term | Meaning |
|---|---|
| Example tag | A visible "Example" label on any sample post, reel or tile that is not a real customer's content |
| Paid plan | A `Plan` row with `priceMonthlyCents > 0` (today: Starter, Pro, Premium) |
| Pause motion | The nav toggle that stops all video loops and CSS loops on the site |
| Readiness source | The source the app already uses to decide whether direct publishing is available for a platform |
| Placeholder media | Generated posters used until real footage exists, listed in `media-manifest.ts` with `isPlaceholder: true` |

---

## Requirements

### Requirement 1: Honest content

**User Story:** As a visitor, I want everything on the site to be true, so that I can trust what I am buying.

#### Acceptance Criteria

1. THE SYSTEM SHALL show a visible "Example" tag on every sample post, reel and tile.
2. THE SYSTEM SHALL NOT show any of the claims listed in §3.3, including the `AboutStats` figures ("10M+ posts generated", "25k+ active brands", "1.5M hours saved", "120+ countries"), the `DynamicOverview` features (competitor intelligence, influencer tracking, A/B testing, dynamic localization, "seamless integration with your tech stack", "zero hallucinations") and the `DynamicHeroText` over-promises ("thousands of posts", multi-format output from one message).
3. THE SYSTEM SHALL show only numbers that are facts about the product: prices, plan limits, credit costs, and module, preset and platform counts.
4. THE SYSTEM SHALL NOT name a language, platform or feature as available unless the app supports it today.
5. THE SYSTEM SHALL NOT show invented customer counts, usage figures, ratings, customer logos or testimonials.
6. WHEN the rebuild starts, THE SYSTEM SHALL have the §3.3 claims removed from the current live page first, before the rest of the rebuild ships.

### Requirement 2: Paid plans only on the website

**User Story:** As the business, I want the website to sell paid plans only, so that no visitor expects a free tier.

#### Acceptance Criteria

1. THE SYSTEM SHALL list in pricing only paid plans read from the `Plan` table (today Starter, Pro and Premium).
2. IF a Free plan row still exists in the database, THEN THE SYSTEM SHALL NOT render it on the site.
3. THE SYSTEM SHALL NOT show the words "free", "Start free", "50 free credits", "free credits", "No card needed" or any other free wording anywhere on the site.
4. THE SYSTEM SHALL format every price in INR with `Intl.NumberFormat('en-IN')` and show "+ GST" next to it.
5. WHEN a visitor selects a plan button, THE SYSTEM SHALL send them to `/signup?plan=<name>`.
6. THE SYSTEM SHALL use the calls to action in §9.2: Nav "See plans" / "Book a demo"; Hero "See plans and pricing" / "Watch it work"; Who it's for "Choose {recommended plan}"; Pricing "Choose Starter" / "Choose Pro" / "Choose Premium"; Final CTA "See plans" / "Book a demo".
7. THE SYSTEM SHALL publish `SoftwareApplication` JSON-LD whose `offers` is an `AggregateOffer` in INR with `lowPrice` and `highPrice` taken from paid plans.

### Requirement 3: Paid-only signup and provisioning

**User Story:** As the business, I want every new account to choose a paid plan, so that no new workspace lands on a Free plan.

#### Acceptance Criteria

1. WHEN a visitor opens `/signup?plan=<name>` with a paid plan name, THE SYSTEM SHALL show a plan picker above the account form with that plan pre-selected, its price and "+ GST".
2. WHEN an email signup is submitted with a valid paid plan, THE SYSTEM SHALL create the workspace with a subscription to that plan in a pending-payment state.
3. IF an email signup is submitted with no plan, an unknown plan or the `FREE` plan, THEN THE SYSTEM SHALL refuse the signup and ask the visitor to choose a paid plan.
4. WHEN a visitor signs up with social sign-in, THE SYSTEM SHALL carry the chosen plan through the OAuth flow cookie and apply the same validation and pending subscription as email signup.
5. THE SYSTEM SHALL NOT subscribe any new workspace to the `FREE` plan, by email or social sign-in.
6. WHILE Stripe keys are not configured, WHEN a signup completes, THE SYSTEM SHALL grant no credits, create a `ContactRequest` of type `DEMO`, and show "Your workspace is reserved. Our team will contact you to activate it."
7. WHEN `auth/me` finds no subscription, THE SYSTEM SHALL report "No plan" instead of `"FREE"` and route the user to plan selection.
8. THE SYSTEM SHALL keep the existing `FREE` plan row for existing workspaces, marked inactive or hidden, and SHALL NOT delete it.
9. THE SYSTEM SHALL make any schema change as an additive migration, with no `prisma db push`, no `migrate reset` and no data deletion.
10. WHERE the team wants it, THE SYSTEM SHALL offer an "Offered on website" switch per plan in Admin → Plans. _(Optional in the design: "if wanted". Not decided.)_

### Requirement 4: Existing features carried over

**User Story:** As a visitor, I want everything the current page explains to still be available, so that the redesign removes nothing useful.

#### Acceptance Criteria

1. THE SYSTEM SHALL present every row of §3.1 on the new home page or on `/about`, `/contact` or `/demo`, as mapped in §3.1.
2. WHILE the `platform.maintenance_banner` flag is on, THE SYSTEM SHALL show the `platform.maintenance_message` setting in a slim amber bar above the nav.
3. WHILE the `platform.maintenance_banner` flag is off, THE SYSTEM SHALL NOT show the maintenance bar.
4. THE SYSTEM SHALL keep the "Skip to main content" link as the first focusable element.
5. THE SYSTEM SHALL show the site name and tagline from `ThemeSetting` in the nav, page metadata and footer.
6. THE SYSTEM SHALL reuse the existing data for the capability marquee, product facts, `FeatureShowcase` items, `AI_CAPABILITIES`, `HowItWorks` steps, `AudienceSelector` audiences, `PrinciplesGrid`, `IntegrationsShowcase` platforms, `PricingPlans` compare rows and FAQ, rewritten in owner language.
7. THE SYSTEM SHALL keep the old landing components that are still imported, and remove only those no longer imported (for example `FeatureFrames`, `DynamicOverview`, `DynamicHeroText`, `HeroLifecycle`), confirmed by a search before deletion.

### Requirement 5: Navigation and motion control

**User Story:** As a visitor, I want a clear nav and the ability to stop motion, so that I can find things and read without distraction.

#### Acceptance Criteria

1. THE SYSTEM SHALL show in the nav: logo, Product, Features, Examples, Pricing, FAQ, Sign in, "Book a demo" (secondary), "See plans" (primary) and a "Pause motion" toggle.
2. THE SYSTEM SHALL make the Pause motion toggle reachable by keyboard from the nav.
3. WHEN a visitor turns Pause motion on, THE SYSTEM SHALL pause every video loop, stop the hero post wall and stop the capability marquee.
4. WHEN a visitor reloads or returns to the site after choosing Pause motion, THE SYSTEM SHALL keep their choice.
5. IF browser storage is unavailable, THEN THE SYSTEM SHALL still honour Pause motion for the current page without an error.
6. WHILE the visitor's system requests reduced motion, THE SYSTEM SHALL show each video's poster frame, show a static post wall, and animate no element.

### Requirement 6: Hero

**User Story:** As a visitor, I want to see real output in the first screen, so that I understand the product without imagining it.

#### Acceptance Criteria

1. THE SYSTEM SHALL show one fixed H1, "A month of posts for your business, ready before your chai.", and SHALL NOT rotate headline text.
2. THE SYSTEM SHALL show the subline "SocialApp writes captions, designs images and plans your calendar in your brand's voice. You approve every post before it goes out."
3. THE SYSTEM SHALL show three checks: "Plans from ₹1,999 a month", "Nothing posts without your approval" and "Built for Indian festivals and local businesses". _(The price in the first check follows the cheapest paid plan.)_
4. WHEN an upcoming festival exists in the `Festival` table, THE SYSTEM SHALL show a pill reading "{Next festival} templates are ready".
5. IF no upcoming festival exists, THEN THE SYSTEM SHALL show a fixed fallback line in the pill.
6. THE SYSTEM SHALL show a phone that plays a 3-clip vertical reel with story progress bars, a caption and an Example tag.
7. THE SYSTEM SHALL show a tilted, slowly scrolling wall of posts behind the phone, hidden from screen readers.
8. THE SYSTEM SHALL show three floating status cards: "3 caption variants", "Approved by Priya" and "Scheduled · Fri 7:00 pm".
9. WHEN the page loads at 1280×800 or 390×844, THE SYSTEM SHALL show the H1, both CTAs and the playing phone without scrolling.
10. THE SYSTEM SHALL keep both hero and final CTA bands dark in light and dark themes.

### Requirement 7: Platform strip and product facts

**User Story:** As a visitor, I want to see which channels SocialApp covers, so that I know it fits where I post.

#### Acceptance Criteria

1. THE SYSTEM SHALL show "Formats sized for every channel you use" with marks and names for the 7 platforms: Instagram, Facebook, LinkedIn, X, TikTok, Pinterest and Google Business.
2. THE SYSTEM SHALL show the 4 product facts (4 modules, 40+ presets, 7 platforms, 5 workflow states).
3. WHEN the product facts first enter the viewport, THE SYSTEM SHALL count them up once, and SHALL show the final values without JavaScript or under reduced motion.
4. THE SYSTEM SHALL show the capability marquee as a thin band under the platform strip.

### Requirement 8: Watch it work

**User Story:** As a visitor, I want to watch the product work, so that I see it instead of reading about it.

#### Acceptance Criteria

1. THE SYSTEM SHALL show a 12–16 s composer loop: brief → generating → 3 variants with brand scores → Instagram preview.
2. IF the composer recording does not exist yet, THEN THE SYSTEM SHALL show the state-driven CSS version, with the finished state as its resting state.
3. THE SYSTEM SHALL show a tour card with a poster and play button, and SHALL NOT autoplay the tour.
4. WHEN a visitor plays the tour, THE SYSTEM SHALL open a focus-trapped dialog with video controls, English captions and a transcript link.
5. WHEN a visitor presses Esc in the tour dialog, THE SYSTEM SHALL close it and return focus to the play button.

### Requirement 9: Feature showcase

**User Story:** As a visitor, I want to see each main feature in action, so that I know what I get.

#### Acceptance Criteria

1. THE SYSTEM SHALL show 7 tabs: Captions & copy, Images, Calendar, Review & approval, Brand Brain, Automation and Analytics.
2. THE SYSTEM SHALL give each tab a title, 2–3 lines of copy, 3 bullet points and a short loop or screenshot.
3. WHEN a visitor uses the arrow keys on the tab list, THE SYSTEM SHALL move between tabs following the ARIA tabs pattern.
4. THE SYSTEM SHALL load media only for the active tab.
5. THE SYSTEM SHALL show the Calendar tab as a 7-column week with platform-coloured chips, an amber-tinted festival day and one chip that loops a drag from Tuesday to Thursday.
6. IF a feature has no finished screen in the app, THEN THE SYSTEM SHALL show a static screenshot of what exists, and SHALL NOT show footage of screens that do not exist.

### Requirement 10: Industry gallery

**User Story:** As a small business owner, I want to see posts for my own industry, so that I can picture SocialApp for my business.

#### Acceptance Criteria

1. THE SYSTEM SHALL show tabs for Restaurant, Café, Salon, Fitness, Boutique and Real estate, each with 6 tiles, one of them tall.
2. WHEN the URL hash is `#examples-<slug>` (for example `#examples-salon`), THE SYSTEM SHALL open that industry's tab.
3. THE SYSTEM SHALL load images only for the active tab.
4. THE SYSTEM SHALL give every image alt text that describes the post, for example "Example Instagram post: wood-fired pizza with the headline 'Wood-fired Fridays'".
5. THE SYSTEM SHALL NOT imply that any gallery post belongs to a real customer.

### Requirement 11: AI modules

**User Story:** As a visitor, I want to see what each AI module makes, so that I know which presets I can use.

#### Acceptance Criteria

1. THE SYSTEM SHALL show 4 module cards from `AI_CAPABILITIES`: Copy & Content, Visual Content, Video and Structured Content.
2. THE SYSTEM SHALL describe the Video module as scripts, hooks and shot lists, and SHALL NOT claim rendered video.
3. THE SYSTEM SHALL show 3 example tiles and the preset chips on each card.
4. WHEN a card has more than 6 presets, THE SYSTEM SHALL show 6 chips and a "+n more" button that reveals the rest.
5. THE SYSTEM SHALL present Structured content and Reels & video assets from the supporting features in this section.

### Requirement 12: How it works

**User Story:** As a visitor, I want to see the steps from brief to published post, so that I know what using it involves.

#### Acceptance Criteria

1. THE SYSTEM SHALL show 5 steps: Describe your business, Pick a module, Generate, Review, Schedule, each with a short looping visual.
2. THE SYSTEM SHALL show the status rail Draft → Review → Approved → Scheduled → Published under the steps.
3. THE SYSTEM SHALL show each status by icon and label, not by colour alone.

### Requirement 13: Festival calendar

**User Story:** As an Indian business owner, I want festival content ready ahead of time, so that I never miss a festival post.

#### Acceptance Criteria

1. THE SYSTEM SHALL show the next 4 festivals from the `Festival` table, each with its date and draft status.
2. THE SYSTEM SHALL show two example festival posts with Example tags.
3. IF the `Festival` table has no upcoming rows, THEN THE SYSTEM SHALL still render the section without errors. _(The design does not say what the empty state shows.)_

### Requirement 14: Who it's for

**User Story:** As a visitor, I want to see the option that fits me, so that I can pick the right plan.

#### Acceptance Criteria

1. THE SYSTEM SHALL show tabs for Owner-operators, Small marketing teams and Agencies.
2. THE SYSTEM SHALL show for each audience what they get, a visual and a "Choose {recommended plan}" button that goes to `/signup?plan=<name>`.
3. WHEN a visitor uses the arrow keys on the audience tabs, THE SYSTEM SHALL move between tabs.

### Requirement 15: Testimonials

**User Story:** As a visitor, I want to read real customer feedback only, so that social proof is genuine.

#### Acceptance Criteria

1. WHILE the `platform.landing_testimonials` flag is on and at least one testimonial is published, THE SYSTEM SHALL show up to 6 published testimonials, each with an optional photo and an optional 6 s feed clip.
2. IF the flag is off or no testimonial is published, THEN THE SYSTEM SHALL render no testimonial section and no empty heading.
3. THE SYSTEM SHALL show only testimonials whose customers gave written consent for their photo.

### Requirement 16: Trust and control

**User Story:** As an owner, I want to know I stay in control and my data is safe, so that I can let SocialApp draft for me.

#### Acceptance Criteria

1. THE SYSTEM SHALL show four short principles: It drafts, you decide · Nothing is simulated · Everything is traceable · Gaps are labelled.
2. THE SYSTEM SHALL show approval before posting, the audit trail, team roles (owner, admin, editor, viewer), the credits ledger, the content library, and that provider keys never reach the browser.
3. THE SYSTEM SHALL show a "Where you can post" table for the 7 platforms with a Generation / Publishing toggle and per-platform notes.
4. THE SYSTEM SHALL take each platform's publishing status from the readiness source, and SHALL NOT hard-code "Live".
5. WHEN a visitor uses the arrow keys on the Generation / Publishing toggle, THE SYSTEM SHALL switch views.

### Requirement 17: Pricing

**User Story:** As a visitor, I want to compare plans clearly, so that I can choose and pay.

#### Acceptance Criteria

1. THE SYSTEM SHALL show the paid plans from the `Plan` table as 3 cards on desktop and 1 column on mobile.
2. THE SYSTEM SHALL highlight Pro with a "Most popular" badge.
3. THE SYSTEM SHALL offer a "Plan cards / Compare all" toggle that switches between cards and a compare table.
4. THE SYSTEM SHALL show these 9 rows in the compare table: monthly credits, text generations, image generations, video assets, brands, team members, platforms, automation recipes, advanced AI models.
5. WHEN a `Plan` row changes, THE SYSTEM SHALL show the new values within 60 seconds (`revalidate = 60`), without a redeploy.
6. WHEN a visitor uses the keyboard on the view toggle, THE SYSTEM SHALL switch between cards and the compare table.

### Requirement 18: FAQ

**User Story:** As a visitor, I want plain answers to common questions, so that I can decide without contacting sales.

#### Acceptance Criteria

1. THE SYSTEM SHALL show the 8 questions in §9.4 in owner language, using native disclosure elements.
2. THE SYSTEM SHALL publish matching `FAQPage` JSON-LD.
3. THE SYSTEM SHALL answer "Is there a free plan?" with: no, every plan is paid monthly from the cheapest plan's price, and a demo is available.
4. THE SYSTEM SHALL NOT publish the answers to "Can I change plans later?" and "Which languages does it write in?" until the open decisions below are settled.

### Requirement 19: Final CTA and footer

**User Story:** As a visitor at the end of the page, I want an obvious next step and links, so that I can act or explore.

#### Acceptance Criteria

1. THE SYSTEM SHALL show "Plan next month's posts this afternoon" with "See plans" and "Book a demo" and a tilted collage of 6 example posts.
2. THE SYSTEM SHALL show a footer with Product, Company, Resources and Account columns, and links to Contact, Book a demo, About, Privacy, Terms and Sign in.
3. THE SYSTEM SHALL use the same footer on `/`, `/about`, `/contact` and `/demo`.
4. THE SYSTEM SHALL point every footer quick link at the new anchors and routes.

### Requirement 20: About, Contact and Demo pages

**User Story:** As a visitor, I want separate pages to learn more, ask a question or book a demo, so that the home page stays focused.

#### Acceptance Criteria

1. THE SYSTEM SHALL serve `/about` with the story, audiences and the full principles, including tenant boundary, provider integrity and publishing honesty under `#principles`, with no invented statistics.
2. THE SYSTEM SHALL serve `/contact` with `ContactRequestForm` of type `CONTACT`.
3. THE SYSTEM SHALL serve `/demo` with `ContactRequestForm` of type `DEMO`, a short "What you'll see in the demo" list and the tour video.
4. WHEN a visitor submits the `/contact` or `/demo` form, THE SYSTEM SHALL create a `ContactRequest` row of the matching type, as the current forms do.
5. THE SYSTEM SHALL list `/about`, `/contact` and `/demo` in `sitemap.ts`.

### Requirement 21: Old anchor redirects

**User Story:** As a visitor with an old link, I want it to still work, so that I land on the right content.

#### Acceptance Criteria

1. WHEN a visitor opens an old anchor on `/`, THE SYSTEM SHALL redirect it: `#contact` → `/contact`, `#book-demo` → `/demo`, `#about` → `/about`, `#overview` → `/#watch`, `#integrations` → `/#trust`, `#ai-capabilities` → `/#modules`, `#content-workflow` → `/#how-it-works`, `#integrity` → `/about#principles`.

### Requirement 22: Media handling

**User Story:** As a visitor on a phone, I want media that loads fast and does not waste data, so that the page stays quick.

#### Acceptance Criteria

1. THE SYSTEM SHALL play every loop as a muted, looping, inline `<video>` with WebM and MP4 sources and a poster, and SHALL NOT use GIF files.
2. WHILE a loop is in the viewport, THE SYSTEM SHALL play it; WHILE it is out of view, THE SYSTEM SHALL pause it.
3. THE SYSTEM SHALL NOT download any video bytes until its section is within 200 px of the viewport.
4. WHILE the visitor's connection reports Save-Data or 2G, THE SYSTEM SHALL show posters only.
5. THE SYSTEM SHALL give every media box a fixed aspect ratio.
6. THE SYSTEM SHALL label feature loops with a one-line description for screen readers and hide decorative loops from them.
7. THE SYSTEM SHALL render the page with placeholder media before real footage exists, list every placeholder in `media-manifest.ts` with `isPlaceholder: true`, and SHALL NOT include fake screenshots of features that do not exist.
8. THE SYSTEM SHALL provide `scripts/optimise-media.mts` that converts masters to AVIF/WebP images and WebM/MP4 video.
9. IF `ffmpeg` is not installed, THEN `optimise-media` SHALL stop with a clear message naming the missing tool.

### Requirement 23: Content without JavaScript

**User Story:** As any visitor, including one without JavaScript or using a screen reader, I want all text available, so that nothing is hidden behind an animation.

#### Acceptance Criteria

1. THE SYSTEM SHALL server-render the text of every section.
2. WHILE JavaScript is disabled, THE SYSTEM SHALL show every section's text and every video's poster.
3. THE SYSTEM SHALL start every reveal animation from a visible state, and SHALL NOT keep content at zero opacity waiting for an observer.
4. THE SYSTEM SHALL keep the home page statically rendered with `revalidate = 60`.

### Requirement 24: Accessibility

**User Story:** As a visitor with a disability, I want the site to work with my tools, so that I can use it like anyone else.

#### Acceptance Criteria

1. THE SYSTEM SHALL meet WCAG 2.2 AA.
2. THE SYSTEM SHALL place text on video and image overlays over a scrim with contrast of at least 4.5:1.
3. THE SYSTEM SHALL follow the ARIA tabs pattern for every tab set (features, examples, audience, platforms, pricing view).
4. THE SYSTEM SHALL make touch targets at least 44 px on mobile.
5. WHEN scanned with axe, THE SYSTEM SHALL report 0 serious or critical violations.

### Requirement 25: Performance

**User Story:** As a visitor on a mid-range phone, I want the page to load fast despite the media, so that I don't leave.

#### Acceptance Criteria

1. THE SYSTEM SHALL reach mobile LCP ≤ 2.0 s (4G, Moto G Power profile), with the H1 text as the LCP element.
2. THE SYSTEM SHALL keep CLS ≤ 0.05.
3. THE SYSTEM SHALL keep total bytes before first interaction ≤ 600 KB (HTML, CSS, JS, hero poster and first reel clip).
4. THE SYSTEM SHALL keep landing JS ≤ 100 KB gzip and home page HTML ≤ 100 KB.
5. THE SYSTEM SHALL score on Lighthouse mobile, on a production build: Performance ≥ 90, Accessibility 100, SEO 100, Best Practices ≥ 95.

### Requirement 26: Design system and theming

**User Story:** As the team, I want the site built from the design system, so that the brand stays consistent and themes work.

#### Acceptance Criteria

1. THE SYSTEM SHALL take every colour, radius, shadow and font from the design-system tokens.
2. THE SYSTEM SHALL NOT use raw palette classes or hex literals in `.tsx`, except platform brand colours kept in one `platform-colors.ts`.
3. WHERE a needed colour stop is missing, THE SYSTEM SHALL add it to both `tokens.css` and `tailwind.preset.ts`.
4. THE SYSTEM SHALL support light and dark themes through the semantic tokens.
5. THE SYSTEM SHALL add no heavy dependency; `simple-icons` is the only new package allowed, and tabs and dialogs use the Radix packages already present.

### Requirement 27: No regressions

**User Story:** As the team, I want the rest of the product untouched, so that the redesign breaks nothing.

#### Acceptance Criteria

1. THE SYSTEM SHALL keep `/login`, `/dashboard/*` and the admin app working.
2. THE SYSTEM SHALL pass `npm run typecheck`, `npm run lint` and `npm run build:web`.
3. THE SYSTEM SHALL cover the landing page with Playwright tests for the behaviours in `prompt-website-redesign.md` (Deliverable 8), including light and dark visual snapshots at 390 and 1280 wide.

---

## Open business decisions (unresolved)

These are not decided. The defaults below are the design's current assumptions and must be confirmed by the business owner before launch. Nothing above should be read as settling them.

| # | Decision | Options | Design default | Affects |
|---|---|---|---|---|
| D1 | Trial or guarantee | None · refund window · paid first month | None | Req 2, Req 3, FAQ 1 |
| D2 | Activation before Stripe is live | Manual activation by the team · invoice / UPI payment link | Manual activation (reserved workspace + `DEMO` contact request) | Req 3.6 |
| D3 | Existing Free workspaces | Keep them as they are · move them to Starter with notice | Not stated | Req 3.8 |
| D4 | Plan change rules | Downgrade and proration rules | Not stated ("confirm before launch") | FAQ 4, Req 18.4 |
| D5 | Supported generation languages | List only languages verified in the generator | Not stated ("list only verified languages") | FAQ 8, Req 18.4, Req 1.4 |
| D6 | "Offered on website" switch per plan in Admin → Plans | Build it · skip it | Optional ("if wanted") | Req 3.10 |
| D7 | Gallery image source | Option A: SocialApp's own image pipeline for 6 demo brands · Option B: licensed stock (Unsplash / Pexels) with overlays | Option A preferred | Req 10 |
| D8 | Free plan row handling | Mark inactive · mark hidden | Either (row must not be deleted) | Req 3.8 |

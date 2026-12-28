# MASTER PROMPT — SOCIALAPP: MARKETING & ACQUISITION SITE
### v2.0 — High-Converting, Truthful, Fast

---

## 0. HOW TO USE THIS DOCUMENT

Build prompt for the **public-facing acquisition site** (`socialapp.com`) for SocialApp, a multi-tenant AI marketing SaaS. **Strictly the public site — never touch the authenticated dashboard codebase, its DB, or its auth.** Shares only: brand tokens, copy facts, and the signup handoff contract (§7.4).

**Start at Phase 0 (Discovery). Do not write code until the discovery report is approved.**

---

## 1. VISION & CONVERSION STRATEGY

> "Convince a busy, overwhelmed business owner they can replace marketing stress with SocialApp in under 3 minutes — truthfully — and get them to start a trial."

**Non-negotiable tension to hold:** this site must convert *and* never overclaim. Every stat, logo, or guarantee shown must be real or explicitly marked illustrative — the same integrity bar the product itself enforces (no fake AI, no fake data) applies to how the product is marketed. A visitor who signs up and discovers the app can't do what the site implied is a churn event, not a conversion.

| The visitor should never have to... | The site should instead... |
|---|---|
| Read paragraphs of jargon | Show a live-feeling animated UI demo of the actual output |
| Wonder if it fits their industry | Auto-surface their vertical's real templates/examples |
| Guess pricing or what's included | Show transparent tiers + an explicitly "illustrative" ROI estimate |
| Hunt for the CTA | Keep one persistent, unambiguous primary action in view |
| Wait for a heavy page | Get sub-1.5s LCP via server components + edge caching |
| Wonder if reviews are real | See attributed, verifiable testimonials only |

---

## 2. AUDIENCE & VERTICAL MESSAGING

Speak to the 15 launch verticals (restaurant, real estate, salon, pharmacy, etc.) in outcome language, not feature language.

- **Hero rotator**: cycles real use-case phrases per vertical ("...your next *menu launch* / *open house* / *client testimonial reel*...").
- **Outcome-framed feature blocks**: "AI writes a week of Instagram captions for your bakery" not "AI Text Generation."
- **Industry landing pages** (`/industries/[slug]`): swap imagery, example outputs, and compliance callouts (e.g., Fair Housing safe-language for real estate, no-medical-claims guardrail for pharmacy) per vertical — generated from the same `BusinessCategory` config the product uses, so app and site never drift out of sync.
- **Templates Gallery** (`/templates` or `/examples`) — a public, filterable wall of real generated posts/reels/captions per vertical. This is the single highest-converting page for a visual AI product; do not skip it.
- **Integrations page** (`/integrations`) — every connected platform (Instagram, Facebook, TikTok, LinkedIn, Google Business Profile, WhatsApp) with real connection scope, not aspirational logos.
- **Comparison pages** (`/compare/[competitor]`) — factual, non-disparaging feature comparisons for SEO capture; claims about competitors must be verifiable, not invented.

---

## 3. ARCHITECTURE & TECH STACK

- **Framework**: Next.js 15, App Router, Server Components by default.
- **Styling**: Tailwind CSS, CSS Grid/Flexbox, gradients.
- **Animation**: Framer Motion for interactive leaf components; pure CSS keyframes for ambient/background effects.
- **Icons**: Lucide React + branded inline SVGs.
- **Fonts**: `next/font` (Inter / Plus Jakarta Sans / Geist), self-hosted, preloaded for hero.
- **i18n**: `next-intl` or App Router native i18n routing if launching multi-language; `hreflang` tags per locale from day one if more than one market is targeted — retrofitting this later breaks URLs and SEO equity.
- **Hosting**: edge-cached static/ISR pages; dynamic OG image generation cached at the edge.

**Boundaries**
- Fully separate app/repo (or workspace package) from the dashboard — no shared Redux/Prisma/chart-library bundles.
- `"use client"` only at leaf interactive nodes (buttons, carousels, calculators); layouts/sections stay server components.
- Brand tokens (colors, type scale, spacing) come from a **shared design-token package** consumed by both the marketing site and the dashboard's Brand Kit system — not reinvented twice.
- Signup CTA hands off to the app via a documented contract (§7.4), not an ad hoc redirect.

---

## 4. PAGE & FEATURE CATALOG

### 4.1 Homepage (`/`)
- Hero: dark-gradient H1, rotating vertical use-cases, one persistent primary CTA, interactive product mockup (real UI, not a mockup illustration).
- Social proof bar: only real, attributable logos/counts; if no verified number exists yet, use a qualitative line ("Used by restaurants, salons, and agencies across [region]") instead of a fabricated figure.
- "Old way vs. new way" comparison.
- Feature marquee (Reels, Carousels, Autopilot, Brand Voice).
- Hoverable feature cards → short real product-capture clips, not staged animations claiming functionality that doesn't exist.
- Testimonial grid, filterable by industry, each with name/business/verifiable source.
- Full-width final CTA.

### 4.2 Product Tour (`/product`)
Four pillars: Business Brain · AI Creation Engine · Smart Scheduling · Analytics & Growth — each with a real captured demo, not a description-only block.

### 4.3 Templates Gallery (`/templates`) — *new*
Public wall of real AI-generated examples by vertical and format (post/reel/carousel/story). Filter by industry, platform, content goal. Each card: "Try this template" → deep-links into a trial signup pre-loaded with that template.

### 4.4 Integrations (`/integrations`) — *new*
Grid of supported platforms with real capability notes (publish, schedule, analytics scope). Never list a platform as supported before the integration is production-ready.

### 4.5 Industry Landing Pages (`/industries/[slug]`)
Programmatic SEO pages, one per vertical, sourced from the shared `BusinessCategory` config: custom H1, real example outputs, vertical-specific compliance/trust callouts.

### 4.6 Pricing (`/pricing`)
- Monthly/yearly toggle, annual discount called out.
- 3 tiers (Starter/Pro/Agency), Pro visually emphasized.
- ROI estimator, explicitly labeled **"Illustrative estimate, not a guarantee"** — sliders for current spend → estimated savings range, never a single confident number.
- Collapsible full feature-comparison table.
- FAQ accordion (billing, cancellation, data ownership, AI usage limits).

### 4.7 Comparison Pages (`/compare/[competitor]`) — *new*
Factual side-by-side tables; every claim sourced/dated; update cadence documented so claims don't go stale and become misleading.

### 4.8 Resources / SEO Engine (`/blog`, `/glossary`)
MDX or headless CMS, fast by default, inline newsletter capture, real authorship.

### 4.9 Trust & Legal (`/privacy`, `/terms`, `/security`, `/status`) — *expanded*
- `/security`: data isolation model (per-business tenancy), encryption at rest/in transit, AI safety rules (no fabricated content, human-in-the-loop publishing), sub-processor list, compliance posture (GDPR/CCPA, SOC 2 status — state actual status, not aspirational).
- `/status`: real uptime/incident history (even a simple embedded status-page widget) — expected at this price point and builds enterprise trust.
- Cookie/consent banner wired to an actual Consent Management Platform gating GTM/analytics firing until consent is given (GDPR/CCPA requirement, not optional).

### 4.10 Support & Company — *new, minimal*
- `/help` or link to a help center (even if it's a simple FAQ/docs site initially).
- `/changelog` — real shipped features only, dated.
- `/careers`, `/about` — only if genuinely staffed; don't fabricate team size or offices.

### 4.11 Signup / Trial Bridge (§7.4)
Not a page catalog item but a required flow: every CTA on the site carries UTM + selected-plan + (optional) selected-template params into the app's signup flow, so the dashboard can pre-populate onboarding (§4.2 in the app prompt) instead of starting cold.

---

## 5. DESIGN SYSTEM & MOTION

**Visual language**: Premium AI SaaS + editorial elegance.
- Colors: deep indigo/midnight base, high-contrast white, saturated amber→purple→indigo accents — sourced from the shared token package (§3), not hardcoded per-page.
- Textures: glassmorphism, subtle grain/noise, faint architectural grid lines — used sparingly, not on every section.
- Lighting: radial-gradient "blooms" behind key elements.
- **Light-mode requirement**: even if dark is the hero identity, provide a real light theme (accessibility + printed/embedded contexts) rather than dark-only.

**Motion**
- Scroll-reveal (`whileInView`) for section entrances.
- Micro-interactions: hover scale, icon micro-motion, shimmering gradients via CSS keyframes.
- **Performance rule**: animate only `transform`/`opacity`; never `width`/`height`/`top`/`left`.
- Respect `prefers-reduced-motion` — disable non-essential motion entirely when set.

---

## 6. SEO, PERFORMANCE & CORE WEB VITALS

**Numeric budgets (not just principles):**

| Metric | Target |
|---|---|
| LCP | < 1.5s (mobile, throttled 4G) |
| CLS | 0 (explicit width/height on all media, no layout-shifting inserts above the fold) |
| INP | < 200ms |
| JS shipped on homepage | < 150KB gzipped for interactive/client bundles |
| Hero image/video | AVIF/WebP, responsive `srcset`, aggressively compressed, preloaded |
| Lighthouse (mobile) | 95+ Performance, Accessibility, Best Practices, SEO |

- Dynamic `generateMetadata` per page; dynamically generated OG images cached at the edge.
- JSON-LD: `SoftwareApplication`, `Organization`, `FAQPage`, `Product` (pricing), `Review` (only for real reviews).
- `hreflang` + locale-specific sitemaps if multi-language (§3).
- Edge caching / ISR for all static and semi-static pages (industry pages, templates gallery, blog).

---

## 7. ANALYTICS, TRACKING & LEAD CAPTURE

- GTM behind a real Consent Management Platform — no tracking fires pre-consent.
- Standardized events: `cta_click`, `pricing_toggle`, `roi_calculator_used`, `template_selected`, `video_play`, `signup_started`, `signup_completed`.
- Lead capture: exit-intent or slide-in offering a genuinely useful asset (e.g., a real downloadable playbook), never a bait-and-switch for an asset that doesn't exist yet.
- **§7.4 Signup Handoff Contract**: CTA → `/signup?plan=X&utm_source=Y&template=Z` → app onboarding reads these params to pre-fill Business Brain draft and skip redundant steps (see app-side onboarding, step 9 "Build My Marketing Plan"). Document this contract explicitly so app and site teams don't drift.

---

## 8. PHASED IMPLEMENTATION PLAN

| Phase | Scope |
|---|---|
| 0 | Discovery: existing site/repo, design tokens, routing, components |
| 1 | Foundation: Next.js 15 setup, Tailwind, fonts, shared token package, base UI (Button/Card/Input) |
| 2 | Core funnel: Homepage, Navbar/Footer, hero animation, marquee, final CTA |
| 3 | Product & Pricing: `/product`, `/pricing` with ROI estimator + comparison table |
| 4 | Discovery surfaces: `/templates`, `/integrations`, `/industries/[slug]`, `/compare/[slug]` |
| 5 | SEO engine: blog/glossary, metadata + schema across all pages, sitemap/hreflang |
| 6 | Trust & support: `/security`, `/status`, `/privacy`, `/terms`, `/help`, `/changelog`, consent banner |
| 7 | Signup bridge: UTM/plan/template handoff contract into app onboarding |
| 8 | Polish: a11y audit, Core Web Vitals tuning against §6 budgets, mobile QA, cross-browser |

---

## 9. TESTING MATRIX

- **3-second blink test**: does the hero alone communicate what SocialApp does and for whom?
- **Lighthouse**: 95+ across all four categories, mobile and desktop.
- **Responsive stress test**: no horizontal scroll at 320px; no stretch/breakage at 2560px+.
- **Truthfulness audit**: every stat, logo, testimonial, and comparison claim on the site is traceable to a real source — no placeholder numbers survive to production.
- **Consent/tracking audit**: confirm zero analytics/marketing scripts fire before consent is granted.
- **Interactive QA**: pricing toggle, ROI estimator, templates gallery filters, mobile menu — no jank, no layout shift.
- **Handoff QA**: every CTA path correctly passes UTM/plan/template params and the app onboarding correctly consumes them.

---

## 10. ABSOLUTE RULES

1. No dashboard code, state, or dependencies bleed into the marketing site.
2. No fabricated stats, logos, testimonials, or competitor claims — ever. Use qualitative language or real numbers only.
3. No "guaranteed" outcome language (ROI, growth, engagement) — illustrative/estimated framing only, consistent with the product's own no-guarantee rules (smart schedule, hashtags, analytics).
4. Speed is a feature — meet the §6 budgets, don't just aim for them.
5. No generic template look — this must read as a funded, premium product, not a theme.
6. No Lorem Ipsum in anything shipped — real, reviewed copy only.
7. Accessibility is mandatory: contrast ratios, `aria-labels`, full keyboard navigation, real light mode.
8. Mobile is priority one — most small-business owners will visit on a phone.
9. No tracking before consent.
10. No page claims a feature/integration/platform the product doesn't actually support yet.

---

## 11. FINAL PRODUCT TEST

A non-technical restaurant owner, on their phone, on a train: understands what SocialApp is in 3 seconds, trusts what they're shown because nothing on the page overclaims, sees their own vertical reflected back at them (templates, examples, compliance notes), and reaches checkout with zero jank and zero layout shift — arriving in the app's onboarding already pre-filled with what they told the site.

**Begin at Phase 0 — Discovery. Do not write code until the discovery report is reviewed and approved.**

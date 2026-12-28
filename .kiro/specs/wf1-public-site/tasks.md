# Implementation Plan

## Overview

Workflow 1: public website header, hero, motion and public integration (units B and H in `implimentation-plan.md`).

Boundary: `apps/web/src/app/page.tsx`, `globals.css`, `HeroShowcase.tsx`, `PauseMotionToggle.tsx`, `Reveal.tsx`, `DynamicHeroText.tsx`, `LandingExtras.tsx`, public routes, sitemap. Only this workflow edits these files.

Rules: local only, no git, port 4700 only (never 3000), don't start a second dev server, never touch `finomics-backend-java`, no db writes, never print `.env` values.

## Tasks

- [x] 1. Header
  - [x] 1.1 Three-region header
    - Brand / section nav / account actions; Sign in and See plans kept together; one row at ≥1280
    - Lower-priority links, Book a demo and the labelled motion switch move into an accessible menu at 1024/768/390 (aria-expanded, Escape closes, focus return); don't shrink type
    - Sticky header clears every anchor (scroll-padding-top); keep theme, maintenance banner, skip link, seven feature destinations
  - [x] 1.2 Verify header
    - Playwright at 1280/1024/768/390 on http://127.0.0.1:4700: no orphaned account row, zero horizontal overflow, keyboard reaches every action

- [x] 2. Hero
  - [x] 2.1 Fixed headline and CTAs
    - H1 "A month of posts for your business, ready before your chai."
    - Sub: "Turn an offer or event into captions and images in your brand's voice. Review the post, then choose when to schedule it."
    - Primary "See plans and pricing" (#pricing), secondary "Watch it work" (#watch); remove timed headline rotation; update page title to match
  - [x] 2.2 Hero composition
    - Phone is the focal point with a recognisable finished-food photo from `public/media/examples`; photo wall becomes a quiet backdrop
    - One captioned Draft → Approved → Scheduled sequence beside or below the phone, never overlaid; keep sample attribution
  - [x] 2.3 Pause motion and wording
    - Pause motion stops all CSS and video loops, works without storage, persists across reload when allowed; reduced-motion and no-JS visitors see final content
    - Reword FAQ "Is there a free plan?" and remove any remaining free/trial wording in `page.tsx`

- [ ] 3. Public integration
  - [x] 3.1 CTAs and links
    - Every public CTA leads to a working destination; old hash links for `/about`, `/contact`, `/demo` still work
  - [~] 3.2 Pricing and structured data
    - Pricing cards, comparison table and JSON-LD match active paid DB plans (Starter/Pro/Premium, INR + GST, USD); omit empty testimonials; label the festival sample as Example when the table is empty
  - [~] 3.3 Verify landing page
    - `$env:E2E_WEB_ORIGIN='http://127.0.0.1:4700'; npx --no-install tsx scripts/e2e/landing-check.mts` at 1280×800 and 390×844
    - One H1 in server HTML, zero horizontal overflow, no console errors, screenshots saved under `redesign-check/wf1/`

## Notes

- Runs in parallel with workflows 2–5. Tasks run in order because they share `page.tsx`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["2.3"] },
    { "id": 5, "tasks": ["3.1"] },
    { "id": 6, "tasks": ["3.2"] },
    { "id": 7, "tasks": ["3.3"] }
  ]
}
```

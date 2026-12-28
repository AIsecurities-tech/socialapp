# SocialApp — Frontend, Theme & Feature Upgrade
## Review findings, updated requirements, and phased delivery plan

_Written: 2026-11-16 · Scope: `apps/web` (landing + client portal), `apps/admin`, `packages/design-system`, project docs_
_Status: proposal — supersedes the UI sections of `SocialMediaApp_Design_System_v4.md` once accepted_

---

## 0. How to read this document

| Part | What it gives you |
|---|---|
| **1. Review findings** | What is wrong or weak today: docs, code, theme, UX. Every item cites a file. |
| **2. Design direction** | The new look: principles, tokens, typography, icons, motion, dark mode. |
| **3. Feature requirements** | Screen-by-screen requirements with acceptance criteria (`REQ-xx`). |
| **4. Delivery plan** | 10 phases, ordered by dependency, with tasks, files, and exit criteria. |
| **5. Quality gates** | Accessibility, performance, testing and visual-regression rules. |
| **6. Documentation cleanup** | Which `.md` files to keep, merge, or archive. |

Priority labels: **P0** = broken or misleading today · **P1** = core experience · **P2** = differentiator · **P3** = polish.

The project's integrity rules still apply to everything below. No fabricated metrics, no fake success states, and capabilities that are off render as visibly unavailable. Where this plan proposes richer visuals (charts, previews), they draw only on real workspace data or are clearly labelled examples.

---

## 1. Review findings

### 1.1 Documentation

There are **26 Markdown files (~17,400 lines)** at the root, plus six overlapping "master prompt" versions. No single file is the source of truth, and several contradict the code:

| # | Finding | Evidence |
|---|---|---|
| D1 | Video module reported ✅ done, but the route does not exist and the nav marks it unavailable | `IMPLEMENTATION_STATUS.md` §H vs `apps/web/src/lib/navigation.ts` (`available: false`); no `apps/web/src/app/dashboard/create/video/` |
| D2 | `/dashboard/ai-marketing/history` reported "permanently REMOVED", but it exists and is linked in nav | `FINAL_IMPLEMENTATION_REPORT.md` §2 vs `apps/web/src/app/dashboard/ai-marketing/history/page.tsx` |
| D3 | The Design System v4 exit criteria are all unchecked, and Toast, Table and client dark mode were never built | `SocialMediaApp_Design_System_v4.md` §4–5 |
| D4 | The design doc ends with leftover chat text ("NEXT STEP — Want me to (a)… or (b)…") | `SocialMediaApp_Design_System_v4.md`, last lines |
| D5 | The `marketing/` app (Next 16, React 19, Tailwind 4, framer-motion) is in the npm workspaces but is not mentioned in the README. It has its own landing page, login and dashboard that duplicate `apps/web` | root `package.json` `workspaces`, `marketing/README.md` is the create-next-app boilerplate |
| D6 | The status doc refers to the repo folder as `atelier/`, but the folder is `SocialApp` | `IMPLEMENTATION_STATUS.md` header note |
| D7 | Six prompt generations (`prompt-1`, `prompt-master-1..4`, `prompt-master-final`, `SocialMediaApp_*` v2/v3/v5/FINAL) with no index of which is current | root |
| D8 | Stray working files at the root: `a.txt`, `b.txt`, `gen.txt`, `.r.txt`, `scratch-*.tsx`, `test-*.ts`, `check-*.ts`, `enable-image.ts`, `force_migrate.js` | root |

### 1.2 Code defects affecting the UI (P0)

These are bugs, not opinions. Several of them make UI elements render wrong right now.

| # | Defect | Where | Effect |
|---|---|---|---|
| C1 | `bg-primary-600` is not a defined token (the preset only defines 50/100/500/700/900) | `components/dashboard/GlobalUX.tsx:12` | The header **Create** button has no background: white text on a white header |
| C2 | Undefined tokens `text-warning-900`, `text-error-900`, `text-success-900`, `border-primary-200` | `app/dashboard/page.tsx:110-135` | Recommendation cards lose their intended text and border colours |
| C3 | 20 more uses of undefined shades (`primary-200/300/400/600/800`) | `calendar/client.tsx`, `SmartAssistantFAB.tsx`, `SidebarShell.tsx`, `AboutUs.tsx`, `campaigns/page.tsx`, admin `design`, `integrations`, `system` pages | Silent no-op styles; hover states and accents missing |
| C4 | `animate-in`, `fade-in-0`, `zoom-in-95` used, but `tailwindcss-animate` is not installed | `design-system/ui/Modal.tsx`, `Select.tsx`, `Dropdown.tsx`, `onboarding/page.tsx` | Modals and menus pop in with no transition |
| C5 | `Card`, `StatTile` and `EmptyState` use `bg-surface` (the page background) instead of `bg-surface-raised` | `design-system/ui/Card.tsx`, `StatTile.tsx`, `StateBlocks.tsx` | Cards blend into the page and only the border separates them |
| C6 | Landing `Reveal` sections are server-rendered at `opacity: 0` and only appear after hydration *and* scroll | `components/landing/Reveal.tsx`, `globals.css .reveal` | Large blank bands for crawlers, link previews, full-page screenshots (`screenshots/public/01-root.png`), and slow devices |
| C7 | The calendar ignores `?view=` and has no previous/next navigation (`useState(() => new Date())` has no setter) | `dashboard/calendar/client.tsx:19-20` | Sidebar links Month/Week/List/Queue/Failed all show the same month. You cannot leave the current month |
| C8 | The sidebar links to tabs that do not exist on the page | `lib/navigation.ts` vs pages | See table 1.3 |
| C9 | The assistant routes to `/dashboard/ai-marketing/campaigns/new`, which does not exist | `SmartAssistantFAB.tsx:41` | 404 after an assistant suggestion |
| C10 | Links to missing routes: `/dashboard/create/video`, `/dashboard/create/visual`, and campaign detail `/dashboard/ai-marketing/campaigns/[id]` | grep of `href="/dashboard…"` | 404s |
| C11 | The "Archived" content filter uses a status that is not in the `PostStatus` enum | `navigation.ts`, `schema.prisma enum PostStatus` | The filter returns nothing or errors |
| C12 | Dashboard tiles link to the wrong places: "Connected accounts" goes to `/calendar`, and "Connect platform" goes to `/settings` instead of `/social` | `app/dashboard/page.tsx:89-92, 125` | Broken information scent |
| C13 | Server component passes `onRetry={() => {}}` to `ErrorBlock`, which renders a `<button onClick>` | `dashboard/analytics/page.tsx:37` | Throws at render on the error path. A retry that does nothing is also misleading |
| C14 | Calendar "Fill gaps" swallows errors (`console.error`) with no user feedback | `calendar/client.tsx:27-36` | Silent failure |
| C15 | Generation job polling is copy-pasted 3 times | `content/create/page.tsx`, `content/creative/page.tsx`, `ModuleGenerator.tsx` | Drift; a fix to one copy misses the others |
| C16 | No toast system, although `@radix-ui/react-toast` is already a dependency; 3 `alert()`/`confirm()` calls | grep | Inconsistent feedback; native dialogs break the visual language |
| C17 | `darkMode: ["class"]` is configured, but there are no dark tokens for the client and only one `dark:` class in the codebase | `apps/web/tailwind.config.ts`, `globals.css` | Dark mode is advertised in the design doc but does not exist |
| C18 | Activity timestamps use `toLocaleString()` on the server | `app/dashboard/page.tsx:158` | Times show in the server's time zone, not the user's |

### 1.3 Navigation ↔ page mismatches

| Nav group | Sub-items in nav that the page does not implement |
|---|---|
| Calendar | `view=month/week/list` (ignored), `view=queue`, `view=failed` |
| Analytics | `tab=platform`, `tab=campaigns`, `tab=ai` (page has only performance / audience / content) |
| Billing | `tab=forecast`, `tab=invoices`, `tab=payment-methods` |
| Settings | `tab=team`, `roles`, `apps`, `api`, `privacy`, `platform` (page has profile / security / notifications / workspace / preferences) |
| Social | `tab=permissions` |
| Automation | `tab=failed` |
| Content | `status=FAILED` exists in nav but not in the page tabs; `status=ARCHIVED` is not a real status |

**Rule going forward:** every nav item must map to a rendered view, enforced by a unit test (see Phase 1).

### 1.4 Theme and visual design

What works:
- The indigo and amber palette is distinctive, and the admin and client apps feel related.
- The admin theme editor with scoped reset is a strong foundation.
- Reduced-motion handling is careful.
- Honest empty and unavailable states are a real strength.

What holds it back:

| # | Issue | Evidence |
|---|---|---|
| T1 | **Incomplete colour scale.** Only 5 primary stops, and no neutral, success, warning or error scales. Developers keep reaching for shades that don't exist (C1–C3) | `tailwind.preset.ts` |
| T2 | **No semantic tokens.** Components hard-code `ink/10`, `ink/15` and `ink/25` for borders, so dark mode and contrast cannot be controlled centrally | throughout |
| T3 | **Icons are Unicode glyphs and emoji** (◈ ✨ ◉ ✦ ▤ □ ⟳ ⌁ ◫ ▦ ○ in the sidebar; 🍕 🎉 ⭐ 👋 on the Create hub; plain letters "S" and "P" for some tiles). They render differently per OS and look unfinished, even though `lucide-react` is already installed | `navigation.ts`, `screenshots/customer/15-dashboard-create.png` |
| T4 | **Flat, low-hierarchy screens.** Every page is a title, a row of bordered boxes and a table. Headings, cards and tables have the same visual weight. There is no elevation scale and no accent surfaces | dashboard, content, calendar screenshots |
| T5 | **Raw enums in the UI**: `INSTAGRAM`, `FACEBOOK`, `FAILED` in caps, and a grey box reading "Media" instead of a thumbnail | `screenshots/customer/17-dashboard-content.png` |
| T6 | **The sidebar is overloaded**: 11 groups and 60+ sub-items, many duplicating in-page tabs. Every group has a chevron, even single-destination ones | `navigation.ts` |
| T7 | **The top bar is empty**: workspace name and Sign out only. No search, notifications, user menu, credits or theme toggle. The workspace list is loaded but no switcher is rendered | `dashboard/layout.tsx` |
| T8 | **The floating assistant button overlaps content** (table rows, calendar cells). (The dark "N" circle in the screenshots is the Next.js dev indicator; it is not in production, but screenshots for docs should be taken from a production build.) | screenshots 15, 17, 20 |
| T9 | **Mobile navigation** is a `<details>` dropdown holding the full desktop tree | `dashboard/layout.tsx:66-87` |
| T10 | **The landing page is very long**: 17 sections, ~12,600 px tall, about 150 KB of HTML. Illustrations are abstract SVG schematics, never the real product | `app/page.tsx` (534 lines), `screenshots/public/01-root.png` |
| T11 | **Admin-chosen colours are not contrast-checked.** An admin can pick a primary that fails AA on white | `apps/admin/(panel)/design`, `layout.tsx` theme injection |
| T12 | The scale is derived from a single hex with fixed HSL lightness values, so many hues (yellow, cyan) produce muddy or low-contrast steps | `apps/web/src/app/layout.tsx:72-86` |

### 1.5 Feature and UX gaps (client portal)

| Area | Today | Gap |
|---|---|---|
| Composer | Stepper form → wait → list of variants | No live platform preview, no inline editing, no per-platform character limits, no image in the same flow, cannot regenerate one variant, progress is a spinner |
| Content library | Table only | No grid or card view, no thumbnails, no search, no platform/date/campaign filters, no detail drawer, no history per post |
| Approvals | Bulk approve or reject in the table | No focused review queue, no reject reason, no comments, no keyboard flow |
| Calendar | Static current month | No navigation, no drag-to-reschedule, no unscheduled tray, no day detail, no time-of-day grid, no queue or failed views |
| Brand | Tabs of forms | No visual brand kit (swatches, logo, fonts), no "how the AI will sound" preview, no completeness score |
| Analytics | Stat tiles and lists | No charts, even for the data that does exist (production over time, credit burn, AI acceptance rate) |
| Campaigns | List | No detail page, no timeline, no per-campaign progress |
| Notifications | `Notification` model exists | No bell, no inbox, no preferences UI connected to it |
| Global | — | No command palette, search, keyboard shortcuts, toasts or undo |
| Workspace | Data for multiple workspaces is loaded | No switcher |
| Localisation | ₹ pricing, Ahmedabad demo, festival module | No INR/IST-aware formatting helpers, and only English is exposed in the UI |

---

## 2. Design direction — "Confident Indigo" (v5)

The aim is to keep the brand recognisable while making it feel like a modern, premium creative tool, closer to Linear, Notion Calendar or Buffer than to a government portal. The trust-first idea from v4 stays; the density and austerity are relaxed.

### 2.1 Principles

1. **Content is the hero.** Posts render as they will look on the platform: image, caption and platform chrome. Tables are the secondary view.
2. **One primary action per screen.** Use one indigo filled button. Amber is reserved for spend actions (generate, upgrade, publish).
3. **Calm surfaces, vivid content.** Use neutral backgrounds and soft elevation, and let colour come from status, platforms and media.
4. **Show state, never hide it.** Every async action has an in-progress, success and failure state, plus a toast or inline confirmation.
5. **Keyboard-first for power users, guided for first-timers.** Provide a command palette and shortcuts alongside checklists and empty-state CTAs.
6. **Honest by design.** Unavailable features are visible but marked. Example data is always labelled "Example".

### 2.2 Colour tokens

Replace the 5-stop HSL derivation with **full 11-stop scales generated in OKLCH** (perceptually even, so any admin-chosen hue produces usable steps). Expose them as CSS variables and map them to **semantic tokens**. Components may use **only semantic tokens**.

**Palette scales** (generated at runtime from the admin theme, and also shipped as defaults in `tokens.css`):

```
--primary-{50,100,200,300,400,500,600,700,800,900,950}   from colorPrimary  (default #2D3079 → step 700)
--accent-{50…950}                                         from colorAccent   (default #D97706 → step 600)
--neutral-{0,25,50,100,200,300,400,500,600,700,800,900,950}  cool grey, hue-tinted toward primary
--success-{50,100,500,600,700}  --warning-{…}  --danger-{…}  --info-{…}
```

**Semantic tokens** (light and dark values):

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | neutral-25 | neutral-950 | App background |
| `--bg-subtle` | neutral-50 | neutral-900 | Sidebars of panels, table headers |
| `--surface` | neutral-0 | neutral-900 | Cards, popovers |
| `--surface-raised` | neutral-0 + shadow-md | neutral-800 | Modals, dropdowns |
| `--surface-sunken` | neutral-100 | neutral-950 | Inputs, wells, calendar off-days |
| `--border` | neutral-200 | neutral-800 | Default borders |
| `--border-strong` | neutral-300 | neutral-700 | Inputs, dividers that need contrast |
| `--fg` | neutral-900 | neutral-50 | Body text |
| `--fg-muted` | neutral-600 | neutral-400 | Secondary text (AA ≥ 4.5:1 on `--surface`) |
| `--fg-subtle` | neutral-500 | neutral-500 | Placeholders, metadata (large or decorative only) |
| `--primary` / `--primary-fg` | primary-700 / white | primary-400 / neutral-950 | Primary buttons, links, focus |
| `--primary-soft` / `--primary-soft-fg` | primary-50 / primary-800 | primary-950 / primary-200 | Selected states, chips |
| `--accent` / `--accent-fg` | accent-600 / white | accent-500 / neutral-950 | Spend CTAs |
| `--{success,warning,danger,info}` + `-soft` + `-fg` | 600 / 50 / 800 | 400 / 950 / 200 | Status |
| `--ring` | primary-500 | primary-400 | Focus rings |
| `--sidebar-bg` / `--sidebar-fg` / `--sidebar-active` | primary-950 / white / primary-800 | neutral-950 / neutral-200 / neutral-800 | Shell |

**Platform colours** (fixed, not themeable; used for chips, calendar stripes and preview frames):
Instagram `#E1306C` · Facebook `#1877F2` · LinkedIn `#0A66C2` · X `#0F1419` · TikTok `#000000` with `#25F4EE` accent · Pinterest `#E60023` · Google Business `#4285F4` · YouTube `#FF0000`.

**Post status colours** (icon + colour + text, never colour alone):

| Status | Token | Icon (lucide) |
|---|---|---|
| DRAFT | neutral | `FilePen` |
| GENERATING | info (animated) | `Loader2` |
| REVIEW | warning | `Eye` |
| APPROVED | primary | `CheckCircle2` |
| SCHEDULED | info | `CalendarClock` |
| PUBLISHING | info (animated) | `Send` |
| PUBLISHED | success | `CircleCheckBig` |
| FAILED | danger | `AlertTriangle` |
| REJECTED | neutral, strikethrough | `XCircle` |

### 2.3 Typography

| Role | Font | Size / line height / weight |
|---|---|---|
| Display XL (landing hero) | Sora (admin-selectable) | 56/60, 600, tracking −0.02em; 40/44 on mobile |
| Display L (page title) | Sora | 30/36, 600, −0.015em |
| Heading M (section) | Sora | 20/28, 600 |
| Heading S (card title) | Inter | 16/24, 600 |
| Body | Inter (admin-selectable) | 14/20 in the app, 16/26 on the landing page |
| Small / meta | Inter | 12/16, 500 |
| Overline | Inter | 11/16, 600, uppercase, +0.08em |
| Numeric (stats) | Inter with `font-variant-numeric: tabular-nums` | 28/32, 600 |
| Mono (API keys, IDs) | JetBrains Mono | 13/20 |

- Self-host the 12 allowed font families as static files under `apps/web/public/fonts` with `font-display: swap` and preload only the two active families. This removes the Google Fonts round-trip that `IMPLEMENTATION_STATUS.md` names as the last third-party request.

### 2.4 Spacing, radius, elevation, motion

- **Spacing:** 4 px base. Page gutter 16 / 24 / 32 px (mobile / tablet / desktop). Card padding 20 px. Section gap 32 px.
- **Radius:** themable `--radius` (default 12). Derived steps: `sm = r/3`, `md = r*0.67`, `lg = r`, `xl = r*1.33`, `full`.
- **Elevation:** 4 levels, as tokens:
  - `--shadow-xs` (cards at rest)
  - `--shadow-sm` (hover)
  - `--shadow-md` (popovers)
  - `--shadow-lg` (modals and drawers)
  - In dark mode, shadows are replaced by a 1 px lighter border and a surface step.
- **Motion tokens:**
  - durations: `--dur-fast 120ms`, `--dur-base 200ms`, `--dur-slow 320ms`
  - easings: `--ease-out cubic-bezier(.22,1,.36,1)`, `--ease-in-out cubic-bezier(.65,0,.35,1)`
  - Add `tailwindcss-animate` for enter and exit. Keep the existing reduced-motion block.
- **Iconography:** `lucide-react` only, 1.75 stroke, 16 px inline, 20 px in nav, 24 px in tiles. Brand logos via `simple-icons` (SVG, tree-shaken) for the platform marks. **No emoji as UI icons.**

### 2.5 Dark mode

- Client app: **System / Light / Dark** toggle in the user menu, persisted in `User.preferences` (server) plus a cookie so SSR avoids a flash. Admin app: dark by default, light optional.
- Implemented purely through semantic tokens under `[data-theme="dark"]`; no `dark:` classes in components.
- The theme editor generates both light and dark scales from the same admin colours and **blocks saving** any combination where `--primary` on `--surface` or `--fg-muted` on `--surface` falls below 4.5:1, with a suggested nearest-passing shade.

### 2.6 Before/after at a glance

| Element | Now | Target |
|---|---|---|
| Sidebar | Glyph icons, 11 expandable groups, 60+ links | Lucide icons, 8 primary items + "More", groups expand only when they have more than one distinct destination, page tabs stay on the page |
| Top bar | Workspace name, Sign out | Breadcrumb · ⌘K search · Create (split button) · credits meter · notifications · help · avatar menu (theme, workspace switcher, sign out) |
| Content row | Caps enum, "Media" box | Platform logo chip, real thumbnail, caption preview, status pill with icon, relative time |
| Stat tile | Number in a box | Number, delta or limit bar, sparkline when history exists, click-through |
| Calendar cell | Empty white box | Platform-striped post chips with thumbnails, a "+" on hover, drop target, best-time dot |
| Assistant | Floating orange circle over content | Right-side panel (⌘J) that pushes content; launcher lives in the top bar |

---

## 3. Feature requirements

Each requirement has an ID, priority, and acceptance criteria (AC). Routes are under `apps/web/src/app/dashboard` unless stated.

### 3.1 App shell (P1)

**REQ-01 Top bar.**
- AC:
  - Shows a breadcrumb on desktop.
  - Search trigger (⌘K / Ctrl K).
  - Split "Create" button whose menu lists Post, Image, Carousel, Campaign, Autopilot.
  - Credits meter (balance/limit, amber at < 20 %, links to billing).
  - Notifications bell with unread count.
  - Help menu (docs, shortcuts sheet `?`, contact).
  - Avatar menu (profile, theme toggle, workspace switcher, sign out).
- Height 56 px, sticky, blurred `--surface` at 85 %.

**REQ-02 Sidebar v2.**
- AC:
  - Lucide icons.
  - Primary items: Home, Create, Content, Calendar, Campaigns, Brand, Analytics, Automation. Below a divider: Social accounts, Billing, Settings.
  - In-page tabs are removed from the sidebar, except Content status filters, which appear as a compact count list under Content.
  - Collapsed rail with tooltips.
  - Keyboard navigable (↑/↓, Enter, ←/→ to collapse and expand).
  - Active item has a 3 px accent bar plus a `--sidebar-active` fill.
  - Item counts only for actionable queues: Review count, Failed count.

**REQ-03 Mobile shell.**
- AC:
  - Below 1024 px the sidebar becomes a Radix `Dialog` sheet from the left.
  - Below 640 px a 5-item bottom bar (Home, Calendar, Create (centre, raised), Content, Menu).
  - All screens usable at 360 px wide with no horizontal scroll.

**REQ-04 Command palette (⌘K).**
- AC:
  - Searches navigation, actions ("New festival post", "Connect Instagram", "Switch to dark mode") and posts (by caption, server-side `GET /api/search?q=` limited to 20, workspace-scoped).
  - Recent items.
  - Fully keyboard-operable; screen-reader announced result count.

**REQ-05 Notifications centre.**
- AC:
  - Bell popover lists `Notification` rows (generation finished or failed, post published or failed, approval requested, credits low) with mark-read and mark-all-read.
  - Deep links to the item.
  - Polls every 60 s, or uses SSE if available.
  - `/dashboard/notifications` full page with filters.

**REQ-06 Toasts and confirmations.**
- AC:
  - `Toaster` (Radix Toast) mounted once.
  - `toast.success/error/promise` helper.
  - Every mutation shows feedback.
  - Destructive actions use `ConfirmDialog`, never `window.confirm`.
  - Reversible actions (archive, reject) offer **Undo** for 6 s.

**REQ-07 Assistant panel.**
- AC:
  - The FAB is replaced by a top-bar button plus ⌘J, opening a 400 px right panel that resizes main content on ≥ 1280 px and overlays below that.
  - Conversation persists for the session.
  - Suggested actions render as buttons, not auto-redirects after 1.5 s.
  - All target routes exist (fixes C9).

**REQ-08 Workspace switcher.**
- AC:
  - Lists memberships with plan badge.
  - Switching sets the active workspace server-side (cookie or session claim) and refreshes.
  - Hidden when the user has one workspace.

### 3.2 Home / Overview (P1)

**REQ-10 Personal greeting and focus card.**
- AC: "Good morning, {name}" with today's date in the user's time zone, and one "focus" CTA chosen by rule priority:
  1. Failed publishes
  2. Posts awaiting review
  3. Setup incomplete
  4. Empty week ahead
  5. Default: "Create something"

**REQ-11 Stat row.**
- AC:
  - 4 tiles: credits (with progress bar), awaiting review, scheduled this week, connected accounts.
  - Each tile is clickable to the correct destination (fixes C12).
  - Sparkline only when ≥ 7 days of history exist.

**REQ-12 Week-ahead strip.**
- AC: 7 day columns with post chips (thumbnail and platform), empty days show "+ Plan a post", and drag from the strip into the calendar is not required on this view.

**REQ-13 Setup progress.**
- AC: The Getting Started checklist collapses into a progress card (n/6) until complete, then disappears and is reachable from Help.

**REQ-14 Recent generations.**
- AC: The last 6 AI outputs as cards (thumbnail or caption excerpt, status, "Open"), from `AIGenerationRecord` and `Post`.

**REQ-15 Activity feed.**
- AC: Grouped by day, actor avatar, human-readable verbs ("Priya approved 'Diwali offer'"), client-side relative time (fixes C18).

### 3.3 Composer — unified create experience (P1, flagship)

Replaces `content/create`, `content/creative`, `create/structured`, `ModuleGenerator` and the per-intent AI Marketing pages' forms with **one composer** configured by presets. AI Marketing intents (Festival, Offer, Hiring, Product, Review, Ideas) become preset cards that open the composer pre-filled.

Route: `/dashboard/create/[mode]` where `mode ∈ post | image | carousel | ideas`, with `?preset=` and `?postId=` (edit existing).

**REQ-20 Layout.**
- AC: Three-zone layout on ≥ 1280 px:
  - Left (360 px): the brief.
  - Centre: variants.
  - Right (380 px): live preview.
- Tablet: brief and variants stacked, with the preview in a toggleable drawer.
- Mobile: a step-by-step flow with a sticky bottom action bar.

**REQ-21 Brief panel.**
- AC: Fields:
  - goal (free text with suggestion chips)
  - platform multi-select (logo chips)
  - content type
  - tone (segmented: Friendly / Professional / Playful / Bold, plus custom)
  - language (EN, HI, GU and others the backend supports)
  - product/offer picker (from `Product`)
  - festival picker (from `Festival`, sorted by upcoming date)
  - call-to-action
  - "Advanced": special instructions, hashtag count, emoji on/off, length (short/medium/long)
- Brand context is summarised in a collapsible "Using your brand voice: …" box with an Edit link.

**REQ-22 Generation progress.**
- AC:
  - Stepped live status (Queued → Writing → Checking brand fit → Done) driven by job status.
  - Skeleton variant cards appear immediately.
  - Cancel button.
  - Clear error with the classified reason (`PROVIDER_NOT_CONFIGURED` etc.) and the next step.
  - Credits that will be spent shown on the Generate button ("Generate · 1 credit").

**REQ-23 Variant cards.**
- AC:
  - 2–4 variants side by side (or stacked).
  - Each card shows caption, hashtags as removable chips, character count against the platform limit (red when over), and quality score badge.
  - Actions: Select, Edit inline (contentEditable textarea with autosize), Regenerate this one, Shorter / Longer / More casual (one-click rewrites), Copy.

**REQ-24 Live platform preview.**
- AC:
  - Pixel-faithful frames for Instagram feed, Instagram story, Facebook, LinkedIn, X and Google Business.
  - Uses the brand logo and name, the selected image, and the caption with "…more" truncation at the platform's real fold.
  - Tabs per selected platform.
  - Light and dark preview toggle.

**REQ-25 Media.**
- AC:
  - Attach from brand assets, upload (existing `/api/assets/upload`), or "Generate image" inline using the image job.
  - Images shown in the preview.
  - Simple crop to platform aspect ratio (1:1, 4:5, 9:16, 1.91:1).
  - Alt-text field (AI-suggested).

**REQ-26 Finish actions.**
- AC: Sticky footer with:
  - Save draft
  - Send for review
  - Approve & schedule (opens a date-time picker with "best time" suggestions from the brand's posting preferences, labelled as suggestions)
  - Autosave every 10 s with a "Saved" indicator.

**REQ-27 Shared hook.**
- AC: `useGenerationJob()` in `apps/web/src/lib/hooks` owns submit, poll (backoff 1 s → 3 s, abort on unmount), and error mapping. All three duplicated loops are deleted (fixes C15).

**REQ-28 Carousel mode.**
- AC: Slide strip (add, reorder by drag, delete), per-slide headline and body, cover-slide template picker, and a preview that swipes.

**REQ-29 Ideas mode.**
- AC: Generates 10 idea cards (hook, format, why it fits). Each card has "Write this" (opens post mode pre-filled) and "Save to ideas board".

### 3.4 Content library (P1)

**REQ-30 Views.**
- AC: Grid (default, card with thumbnail, platform chips, status pill, scheduled time) and Table (dense). The view choice persists per user.

**REQ-31 Filter bar.**
- AC:
  - Search (caption text).
  - Filters: status (multi), platform (multi), content type, campaign, date range, created by.
  - Active filters as removable chips.
  - Filters are URL-encoded (shareable).
  - Server-side pagination with infinite scroll in grid, pages in table.

**REQ-32 Status tabs.**
- AC: All, Drafts, Review, Approved, Scheduled, Published, Failed with live counts. Remove "Archived", or add `ARCHIVED` to `PostStatus` via an additive migration if archive is wanted (fixes C11). Decide in Phase 0.

**REQ-33 Bulk actions.**
- AC: Selecting items reveals a floating action bar at the bottom (n selected · Approve · Reject · Schedule · Add to campaign · Duplicate · Delete) with undo.

**REQ-34 Post detail drawer.**
- AC: Right drawer (640 px) opened by URL `?post=id`, showing:
  - preview (platform tabs)
  - variants
  - media
  - status timeline (created → generated → reviewed → scheduled → published) from `AuditLog`
  - comments
  - actions
- Editing opens the composer.

### 3.5 Review and approvals (P1)

**REQ-40 Review queue** at `/dashboard/content/review`.
- AC:
  - Split view: list on the left, large preview on the right.
  - Shortcuts: `J`/`K` to move, `A` approve, `R` reject (requires reason chips: Off-brand, Inaccurate, Tone, Other + text), `E` edit.
  - Progress "3 of 12".
  - Celebration empty state when the queue is cleared.

**REQ-41 Comments.**
- AC: Threaded comments per post with @mention of workspace members, shown in the drawer and the review queue, and creating a `Notification` for the mentioned person. Requires an additive `PostComment` model.

**REQ-42 Approval rules UI** (P2).
- AC: Settings → Workspace: "Require approval before scheduling" toggle, and approver roles.

### 3.6 Calendar (P1)

**REQ-50 Navigation.**
- AC:
  - Prev / Today / Next.
  - Month picker.
  - URL state `?view=month|week|list|queue|failed&date=YYYY-MM-DD` read by the server page and passed down (fixes C7).
  - Time zone shown in the header ("All times IST").

**REQ-51 Post chips.**
- AC: A left stripe in the platform colour, a 24 px thumbnail, time, and caption excerpt. Status is shown by an icon. More than 3 posts on a day shows "+n more", which opens a day popover.

**REQ-52 Drag and drop.**
- AC:
  - Drag a chip to another day or time slot to reschedule (PATCH schedule, optimistic, rolls back with a toast on failure).
  - Drag from the **Unscheduled tray** (right rail listing APPROVED or DRAFT posts without a date) onto a day to schedule.
  - Keyboard alternative: "Move to…" in the chip menu.
  - Implemented with `@dnd-kit/core`.

**REQ-53 Week view.**
- AC: Hourly grid 6:00–23:00 with a now-line, and 15-minute snapping.

**REQ-54 Queue and Failed views.**
- AC:
  - Queue: chronological list of SCHEDULED and PUBLISHING posts with countdowns.
  - Failed: FAILED posts with the error reason and Retry / Edit / Reschedule.

**REQ-55 Quick-create.**
- AC: Clicking an empty slot opens a popover ("Write a post for Tue 18 Nov, 6:00 pm") that launches the composer with `scheduledAt` pre-filled.

**REQ-56 Fill gaps.**
- AC: Shows a preview of what will be generated (n posts, dates, credit cost) before running, with progress and result toasts (fixes C14).

### 3.7 Brand studio (P1)

**REQ-60 Brand kit overview.**
- AC: A visual card shows the logo, colour swatches (click to copy hex), fonts (rendered in the font), a voice summary, and a completeness ring (n/8 sections).

**REQ-61 Voice editor.**
- AC:
  - Sliders: Formal ↔ Casual, Serious ↔ Playful, Concise ↔ Detailed, Reserved ↔ Bold.
  - Do / Don't word lists as chips.
  - Sample-phrases field.
  - "Preview the voice" generates one sample caption (1 credit, clearly labelled) beside the sliders.

**REQ-62 Products, services and offers.**
- AC: Card grid with image, price (INR-formatted), and active-offer badge. Add and edit happen in a side drawer, not a page navigation. Each card has a "Promote this" button that opens the composer with a Product preset.

**REQ-63 Assets.**
- AC: Drag-and-drop upload, grid with filters (logo, photo, video, other), and a lightbox preview.

**REQ-64 Analyzer.**
- AC: URL input leading to an extracted brand summary diff ("We found: tone, colours, products"), with Accept / Ignore per field.

### 3.8 Campaigns (P2)

**REQ-70 Campaign list.**
- AC: Cards showing name, date range, progress bar (posts published/planned), platforms and status.

**REQ-71 Campaign detail** at `/dashboard/campaigns/[id]` (also fixes C10).
- AC: Header with goal and dates, a timeline (Gantt-lite by day), a posts board grouped by status, "Add posts" (opens the composer with `campaignId`), and a results tab (production metrics now, platform metrics when connected).

**REQ-72 Campaign wizard** at `/dashboard/campaigns/new` (fixes C9).
- AC: 3 steps (Goal and dates → Channels and cadence → Review plan with the generated post outline and credit estimate). Creates the campaign plus draft posts.

### 3.9 Analytics (P2)

Charts use **only real data**. Platform metrics stay behind the existing honest unavailable state.

**REQ-80 Production analytics** (available now).
- AC: Charts for:
  - posts created per week by status (stacked bar)
  - content-type mix (bar)
  - AI acceptance rate (variants selected vs generated, from `PostVariant.isSelected` / `AIGenerationRecord`)
  - average review time
  - credit burn per week (line)
- Date range picker. Export CSV.

**REQ-81 Platform analytics** (once accounts are connected).
- AC: Reach, engagement and follower trend per platform, a top-posts table with thumbnails, and a best-time heatmap (day × hour).

**REQ-82 Nav alignment.**
- AC: Tabs become Overview · Content · Platforms · Campaigns · AI usage, matching the sidebar (fixes 1.3).

Library: Recharts (already compatible with React 18), themed via semantic tokens, with an accessible data-table fallback per chart.

### 3.10 Automation (P2)

**REQ-90 Recipe gallery.**
- AC: Illustrated cards ("Weekly content autopilot", "Festival auto-posts", "Repurpose top post", "Low-credit alert"), each with "Use recipe" opening a pre-filled builder.

**REQ-91 Builder.**
- AC: A readable sentence-style builder: **When** [trigger] **then** [action] **for** [platforms] **with** [approval required ✓]. Shows the next 3 run times and a credit estimate per run.

**REQ-92 Runs.**
- AC: Table with status icons, duration, posts produced, and a link to output. A Failed tab with Retry (fixes the missing `tab=failed`).

### 3.11 Social accounts (P1)

**REQ-100 Platform cards.**
- AC: Brand logo, account name and avatar when connected, status (Connected / Expiring in n days / Disconnected / Not available in this deployment), and Connect / Reconnect / Disconnect with confirmation.

**REQ-101 Permissions tab.**
- AC: Per platform, lists the scopes granted and what each enables (publish, read insights).

### 3.12 Billing (P1)

**REQ-110 Plan and usage.**
- AC: Current plan card with renewal date, a credit gauge, a usage-by-operation breakdown (caption / image / assistant), and a forecast ("At this rate you'll run out on 24 Nov"), computed from the last 14 days and labelled as an estimate.

**REQ-111 Upgrade.**
- AC: Plan comparison (cards on mobile, table on desktop), the current plan highlighted, INR pricing with GST note, and an annual/monthly toggle when plans support it.

**REQ-112 History and invoices.**
- AC: Credit transaction ledger with filters. The Invoices and Payment methods tabs either render from Stripe or show the honest unavailable state; they must not 404 (fixes 1.3).

### 3.13 Settings (P1)

**REQ-120 Tab completeness.**
- AC: Profile, Workspace, Team & roles, Notifications, Appearance (theme, density: comfortable/compact, language, time zone, week start), Security, Connected apps, Data & privacy (export, delete workspace). Anything not built is either removed from nav or shown as an unavailable state (fixes 1.3).

**REQ-121 Team.**
- AC: Member list with role select, invite by email (honest "email provider not configured" state with a copy-invite-link fallback), and remove with confirmation.

**REQ-122 Remove "Platform (Design & Branding)"** from client settings; it is an admin concern.

### 3.14 Onboarding (P1)

**REQ-130 Guided first run.**
- AC: 4 steps, full-screen with progress:
  1. Business basics (name, industry chips, city).
  2. Brand: logo upload, colour picker with auto-extract from logo, website URL to the analyzer.
  3. Voice (3 sliders and sample).
  4. Connect a platform (skippable).
- Ends on a "Your first post" moment: generates 1 sample post in the composer preview.
- Each step saves independently.

### 3.15 Landing page and auth (P1)

> **Updated 2026-11-16:** the landing page's look, structure and media are now specified in [WEBSITE_VISUAL_REDESIGN.md](WEBSITE_VISUAL_REDESIGN.md), which supersedes REQ-141 and REQ-142 below. REQ-140, REQ-143 and REQ-144 still apply.

**REQ-140 Fix Reveal** (fixes C6).
- AC: Content is visible in server HTML. The fade-up is applied only when `<html class="js">` is set by an inline script *and* the element is below the fold at hydration. Lighthouse SEO 100, and full-page screenshots contain no blank bands.

**REQ-141 Tighten to 10 sections.**
- AC: Order:
  1. Nav
  2. Hero with a **real product screenshot** (composer with preview) in a browser frame
  3. Logos and trust strip
  4. 3 core value blocks (Create → Approve → Publish) with real UI crops
  5. Feature tabs (Composer, Calendar, Brand, Automation) with screenshots
  6. Festival/regional-business section (the differentiator for Indian SMBs)
  7. Pricing
  8. Testimonials (DB-backed, hidden when none are published)
  9. FAQ
  10. Final CTA and footer
- About, Contact and Book demo move to `/about`, `/contact` and `/demo`.
- HTML ≤ 80 KB.

**REQ-142 Visual polish.**
- AC: Hero gradient mesh in primary-950 → primary-800 with a subtle grid, display type 56/60, an amber CTA plus a ghost secondary, and a sticky nav that condenses on scroll. Dark-mode aware.

**REQ-143 Marketing app decision.**
- AC: Pick one landing implementation. **Recommendation:** port the useful `marketing/src/components/marketing/*` pieces (AnalyticsDemo, CalendarDemo, Pricing, FAQ) into `apps/web/src/components/landing`, then remove `marketing/` from workspaces and archive it. Two frameworks (Next 15/React 18/Tailwind 3 versus Next 16/React 19/Tailwind 4) cannot share the design system cleanly.

**REQ-144 Auth.**
- AC:
  - Keep the illustrated split layout.
  - Add password strength meter and caps-lock warning on signup.
  - Inline field errors.
  - The "Need a hand?" bubble must not overlap the footer on short viewports.

### 3.16 Admin panel (P2)

**REQ-150 Shared shell.**
- AC: Uses the same design-system shell components as the client (Sidebar, Topbar, CommandPalette) with an admin variant (amber "ADMIN" badge in the top bar, audit notice).

**REQ-151 DataTable everywhere.**
- AC: Users, content, jobs, audit, contact requests and credits use one `DataTable`:
  - sortable columns
  - column visibility
  - sticky header
  - row selection
  - server pagination
  - CSV export
  - row click to open a detail drawer

**REQ-152 Overview dashboard.**
- AC: KPI tiles with 30-day sparklines (signups, generations, failures, credit spend), a queue health panel (depth, oldest job age, worker heartbeat), a provider health grid (status dot, p50 latency, error rate), and recent admin actions.

**REQ-153 Theme editor v2.**
- AC:
  - Live split preview (client dashboard mini, landing hero, login) in light *and* dark.
  - Generated scale swatches.
  - Contrast checker with pass/fail badges and auto-fix (fixes T11).
  - Draft → Publish → Roll back versions (closes the open "versioned theme publish/rollback ⬜").

---

## 4. Delivery plan

Phases are ordered by dependency. Each phase ends green on `npm run validate` and the Playwright suites. Estimates assume one full-stack developer; parallelise Phases 5–8 across people if available.

### Phase 0 — Stabilise and clean up (2–3 days) · P0

| Task | Files |
|---|---|
| 0.1 Fix undefined tokens C1–C3 (temporary: map to the nearest existing stop; permanent fix in Phase 1) | `GlobalUX.tsx`, `dashboard/page.tsx`, `calendar/client.tsx`, `SmartAssistantFAB.tsx`, `SidebarShell.tsx`, `AboutUs.tsx`, `campaigns/page.tsx`, admin `design/integrations/system` |
| 0.2 Install `tailwindcss-animate` and add it to both Tailwind configs (C4) | `apps/*/tailwind.config.ts`, `package.json` |
| 0.3 Cards, StatTile and EmptyState → `bg-surface-raised` (C5) | `packages/design-system/src/components/ui/*` |
| 0.4 Make `Reveal` progressive (C6) | `components/landing/Reveal.tsx`, `globals.css`, `app/layout.tsx` (inline `js` class script) |
| 0.5 Fix dashboard links (C12), analytics `onRetry` (C13), client-side timestamps (C18) | `dashboard/page.tsx`, `analytics/page.tsx`, new `components/RelativeTime.tsx` |
| 0.6 Remove dead links: assistant `campaigns/new` → `campaigns`, `create/visual` → `content/creative`, video item hidden (C9, C10) | `SmartAssistantFAB.tsx`, `create/page.tsx`, `navigation.ts` |
| 0.7 Trim `navigation.ts` to items that render today; decide on ARCHIVED (C11) | `lib/navigation.ts` |
| 0.8 Add `navigation.test.ts`: every nav href resolves to an existing `page.tsx` and every `tab`/`view`/`status` value appears in that page's tab list | `apps/web/src/lib/navigation.test.ts` |
| 0.9 Move stray root files to `scripts/scratch/` or delete; add them to `.gitignore` | root |
| 0.10 Re-run and fix the Playwright suites (noted as stale in `IMPLEMENTATION_STATUS.md`) | `tests/`, `tests-admin/` |

**Exit:** no undefined Tailwind classes. To check, add `scripts/check-tokens.mjs`, which greps for `-(primary|accent|…)-\d+` against the preset and fails CI on unknown stops. All nav links resolve, landing screenshots have no blank bands, and e2e is green.

### Phase 1 — Token system and theming engine (4–5 days)

| Task | Detail |
|---|---|
| 1.1 `packages/design-system/src/theme/scale.ts` | OKLCH scale generator (`culori`): `generateScale(hex) → {50…950}`, `contrast(a,b)`, `nearestPassing(fg,bg,4.5)` |
| 1.2 `tokens.css` rewrite | Palette defaults, semantic tokens for `:root` and `[data-theme=dark]`, shadows, motion, platform and status colours |
| 1.3 `tailwind.preset.ts` rewrite | Map all scales and semantic tokens: `bg-surface`, `text-fg-muted`, `border-border`, `bg-primary-soft`, `shadow-sm`, `ease-out`, `duration-base`… Remove `ink` after migration |
| 1.4 Server theme injection | Replace the HSL math in `apps/web/src/app/layout.tsx` and the admin layout with `buildThemeCss(theme)` from the design-system package (single implementation, unit-tested) |
| 1.5 Theme preference | `User.preferences.theme` (additive migration or JSON field), cookie mirror, inline no-flash script, `ThemeProvider` + `useTheme()` |
| 1.6 Self-hosted fonts | `public/fonts/*`, `@font-face` generator per allowed family, preload active pair, remove Google Fonts links |
| 1.7 Codemod | Replace `ink/10` → `border`, `text-ink-muted` → `text-fg-muted`, `bg-surface` (page) → `bg-bg`, etc. across both apps (scripted with `jscodeshift` or sed and reviewed) |
| 1.8 Token lint | Extend `check-tokens.mjs`: forbid raw palette classes (`red-300`, `amber-400`…) and hex literals in `.tsx` except `platform-colors.ts` |

**Exit:**
- Both apps render identically in light (± intended changes).
- Dark mode works on every client page with no hard-coded colours.
- Unit tests for the scale and contrast functions pass.
- A theme with primary `#FFD400` produces AA-passing button text automatically.

### Phase 2 — Design-system components (6–8 days)

Build in `packages/design-system/src/components`, each with types, a11y notes, and a story on a `/dev/ui` gallery route (dev-only, guarded by `NODE_ENV`). This is cheaper than adding Storybook and still gives visual-regression targets.

| Group | Components |
|---|---|
| Foundations | `Icon` (lucide wrapper), `PlatformIcon` / `PlatformChip`, `StatusPill`, `Kbd`, `VisuallyHidden`, `RelativeTime`, `Money` (INR), `Avatar` / `AvatarStack` |
| Inputs | Button (adds `accent`, `soft`, `link`, icon-only, split button), IconButton, Input, Textarea (autosize, counter), Select, Combobox (searchable), MultiSelect chips, Checkbox, Radio, Switch, Slider, SegmentedControl, DatePicker / DateTimePicker (`react-day-picker`), ColorInput, FileDrop |
| Feedback | Toast / Toaster + `toast()` API, ConfirmDialog, Alert / Banner, Progress (bar and ring), Spinner, Skeleton presets (card, row, chart), EmptyState v2 (illustration slot, primary and secondary action), UnavailableState (kept) |
| Overlays | Modal (sizes), Drawer / Sheet (left and right), Popover, Tooltip, DropdownMenu, ContextMenu, CommandPalette (`cmdk`) |
| Data | DataTable (TanStack Table: sort, select, column toggle, pagination, sticky header, empty and loading states), StatTile v2 (delta, limit bar, sparkline), Chart wrappers (Line, Bar, StackedBar, Donut, Heatmap) on Recharts with token colours, Timeline, ActivityItem |
| Layout | AppShell, Sidebar, Topbar, PageHeader v2 (breadcrumb, actions, tabs slot), Tabs (URL-synced), Section, Card v2 (header, actions, footer), SplitPane, BottomBar |
| Content | PostCard, PostPreview frames (Instagram, Facebook, LinkedIn, X, Google Business, Story), VariantCard, MediaThumb, CalendarChip, HashtagChips, CharCounter |

**Exit:** the gallery renders every component in light and dark, axe reports 0 violations on the gallery, and Playwright visual baselines are captured for the gallery.

### Phase 3 — App shell (3–4 days)

REQ-01 → REQ-08. New `apps/web/src/components/shell/*` built from design-system layout parts, plus:
- `GET /api/search`
- `GET/PATCH /api/notifications`
- `POST /api/workspace/switch`

Delete `GlobalUX.tsx` and `SmartAssistantFAB.tsx`, and convert the mobile `<details>` menu to `Drawer`.

**Exit:** keyboard-only walkthrough of the shell passes, 360 px layout passes, and ⌘K finds any nav item and a post by caption.

### Phase 4 — Composer (8–10 days) · flagship

REQ-20 → REQ-29.
1. `lib/hooks/useGenerationJob.ts` first, with unit tests (mock fetch, backoff, abort).
2. The composer route `create/[mode]/page.tsx` with a preset registry in `lib/presets.ts`. This registry absorbs the current `PRESETS` in `content/create`, the `ModuleGenerator` presets, and the AI Marketing intent pages.
3. Redirect old routes to the composer with matching presets (`next.config.js` redirects) so bookmarks keep working.
4. The Create hub becomes a preset gallery: icon tiles (lucide), grouped into "Everyday", "Moments" (festival, offer, hiring) and "Formats" (carousel, ideas). Autopilot is shown as the featured card.

**Exit:**
- Generating, editing, selecting, attaching an image and scheduling a post works end-to-end in Playwright against the mock provider.
- Old routes redirect.
- The three polling copies are deleted.

### Phase 5 — Content library, review queue, calendar (8–10 days)

REQ-30 → REQ-56.
- Server routes read URL filters; add `GET /api/posts` filter params if missing.
- Add the additive `PostComment` migration.
- Calendar rebuilt on `@dnd-kit/core` and `date-fns` with time-zone-aware helpers (`date-fns-tz`).

**Exit:**
- Drag-reschedule persists and rolls back on a forced 500.
- The review queue is fully keyboard-driven.
- Every sidebar deep link (`?view=`, `?status=`) lands on the right view (covered by the nav test from 0.8).

### Phase 6 — Home, brand studio, social, billing, settings, onboarding (8–10 days)

REQ-10 → 15, 60 → 64, 100 → 101, 110 → 112, 120 → 122, 130.

**Exit:** each screen has loading, empty, error and unavailable states captured in visual baselines, and the onboarding flow reaches the composer preview in ≤ 4 steps.

### Phase 7 — Campaigns, analytics, automation (6–8 days) · P2

REQ-70 → 72, 80 → 82, 90 → 92.

**Exit:** charts show only real data with table fallbacks, the campaign wizard creates drafts linked by `campaignId`, and the automation builder previews the next runs.

### Phase 8 — Landing page and auth (4–5 days)

REQ-140 → 144.
1. Capture real product screenshots from the seeded Bellavista workspace (`scripts/e2e/screenshots.mts`), light and dark, as `next/image` assets.
2. Port the useful `marketing/` components, then remove the workspace.

**Exit:** Lighthouse mobile Performance ≥ 90, Accessibility 100, SEO 100, landing HTML ≤ 80 KB, and no layout shift above 0.05.

### Phase 9 — Admin panel (5–7 days) · P2

REQ-150 → 153. Migrate admin pages to the shared shell and `DataTable`, and add the theme versioning model (`ThemeVersion`, additive).

**Exit:** a theme publish, then rollback, is audited and reflected on the client within the revalidate window, and the contrast checker blocks failing palettes.

### Phase 10 — Hardening (3–4 days)

Run a full a11y audit (axe, plus a manual screen-reader pass with NVDA on Windows), the performance budget check, visual-regression sign-off, docs update (section 6), and remove the `ink` alias tokens.

### Timeline summary

| Phase | Days | Cumulative |
|---|---:|---:|
| 0 Stabilise | 3 | 3 |
| 1 Tokens and theming | 5 | 8 |
| 2 Components | 8 | 16 |
| 3 Shell | 4 | 20 |
| 4 Composer | 10 | 30 |
| 5 Library, review, calendar | 10 | 40 |
| 6 Core screens | 10 | 50 |
| 7 Campaigns, analytics, automation | 8 | 58 |
| 8 Landing and auth | 5 | 63 |
| 9 Admin | 7 | 70 |
| 10 Hardening | 4 | 74 |

About **15 weeks solo**, or about **8 weeks with two people** (Phases 5–9 parallelise once Phase 3 lands).

### New dependencies

| Package | Why | Where |
|---|---|---|
| `tailwindcss-animate` | Enter and exit animations already referenced in code | both apps |
| `culori` | OKLCH scale and contrast | design-system |
| `cmdk` | Command palette | design-system |
| `@tanstack/react-table` | DataTable | design-system |
| `recharts` | Charts | design-system |
| `@dnd-kit/core`, `@dnd-kit/sortable` | Calendar and carousel drag | web |
| `react-day-picker`, `date-fns-tz` | Date and time picking, time zones | design-system, web |
| `simple-icons` | Platform logos (SVG) | design-system |
| `@axe-core/playwright` | a11y in CI | root dev |

All are MIT-licensed, tree-shakeable, and React 18 compatible.

### Additive schema changes (no destructive migrations)

| Change | For |
|---|---|
| `User.preferences Json?` (theme, density, timezone, weekStart, libraryView) | REQ-01, REQ-30, REQ-120 |
| `PostComment { id, postId, userId, body, createdAt }` | REQ-41 |
| `Post.archivedAt DateTime?` (instead of a new enum value) | REQ-32, if archive is kept |
| `ThemeVersion { id, tokens Json, status, createdBy, publishedAt }` | REQ-153 |
| Optional `Post.rejectionReason String?` | REQ-40 |

---

## 5. Quality gates (apply to every phase)

**Accessibility (WCAG 2.2 AA)**
- Text contrast ≥ 4.5:1 and UI components ≥ 3:1 in both themes. Verified automatically for admin-chosen themes.
- Every interactive element is reachable by keyboard and has a visible focus ring (`--ring`, 2 px, 2 px offset).
- Target size ≥ 24×24 px (44×44 on touch for primary actions).
- Status is never communicated by colour alone (icon and text).
- Drag-and-drop always has a keyboard alternative.
- Charts provide a data-table alternative.
- `@axe-core/playwright` runs on every page in the e2e suite; 0 serious or critical violations allowed.

**Performance budgets**

| Metric | Budget |
|---|---|
| Landing LCP (mobile, 4G) | ≤ 2.0 s |
| Any dashboard route first-load JS | ≤ 180 kB gzip |
| Composer route JS | ≤ 230 kB gzip (lazy-load preview frames and the chart lib) |
| CLS | ≤ 0.05 |
| INP | ≤ 200 ms |

- Heavy pieces (Recharts, dnd-kit, cmdk) load via `next/dynamic` on the routes that need them.
- Measure with `npm run build:web && npm run start:web`, never `next dev` (per `IMPLEMENTATION_STATUS.md`).

**Testing**
- Unit (Vitest): scale and contrast, `buildThemeCss`, `useGenerationJob`, nav-integrity test, formatting helpers.
- E2E (Playwright): one journey per REQ group (create → review → schedule → calendar drag → publish-blocked state), on desktop and mobile projects.
- Visual regression: `toHaveScreenshot` for the `/dev/ui` gallery and 12 key pages, in light and dark.

**Responsive breakpoints:** 360, 640, 768, 1024, 1280, 1536. Every page is checked at 360 and 1280 minimum.

**Definition of done (per screen)**
- Loading, empty, error, unavailable and success states designed and implemented.
- Light and dark modes.
- Keyboard pass.
- Mobile pass.
- Toast feedback on every mutation.
- No undefined tokens.
- Visual baseline updated.

---

## 6. Documentation cleanup

Proposed structure (move, don't delete; history stays in `docs/archive/`):

```
README.md                       ← keep; add marketing/ decision, link to docs/
docs/
  architecture.md               ← from architecture.md + phase_2_final_architecture.md
  design-system.md              ← NEW: tokens, components, usage rules (from §2 of this file)
  runbook.md                    ← from RUNBOOK.md
  social-signin-setup.md        ← from SOCIAL_SIGNIN_SETUP.md
  status.md                     ← IMPLEMENTATION_STATUS.md, corrected (D1, D2, D6)
  roadmap/
    ui-ux-redesign-plan.md      ← this file
  performance/                  ← performance_audit.md, _phase2_audit.md, _final_verification.md
  admin-capability-matrix.md
  archive/
    prompts/                    ← prompt-1.md, prompt-master-*.md, SocialMediaApp_*_Prompt_*.md
    reports/                    ← FINAL_IMPLEMENTATION_REPORT.md, ROUTE_INTEGRITY_AUDIT.md,
                                  implementation_plan_*.md
    SocialMediaApp_Design_System_v4.md
```

**Rules**
1. `docs/status.md` is the only place that claims something is "done", and every ✅ links to the file or test that proves it.
2. A doc that describes a route must name the file path; the nav-integrity test keeps it honest.
3. Remove chat leftovers (D4) and stale names (D6).
4. Add a short "Source of truth" table at the top of `README.md` pointing to each doc.

---

## Appendix A — Defect-to-task index

| Defect | Fixed in |
|---|---|
| C1–C3 undefined tokens | 0.1, 1.3, 1.8 |
| C4 missing animate plugin | 0.2 |
| C5 cards blend into page | 0.3, 1.2 |
| C6 landing blank sections | 0.4, REQ-140 |
| C7 calendar nav and views | REQ-50 |
| C8 / 1.3 nav ↔ tab mismatches | 0.7, 0.8, REQ-82, REQ-112, REQ-120 |
| C9–C10 dead routes | 0.6, REQ-71, REQ-72 |
| C11 ARCHIVED status | 0.7, REQ-32 |
| C12 wrong tile links | 0.5, REQ-11 |
| C13 RSC onRetry | 0.5 |
| C14 silent fill-gaps failure | REQ-56 |
| C15 triplicated polling | REQ-27 |
| C16 no toasts / native dialogs | REQ-06 |
| C17 no dark mode | 1.2, 1.5 |
| C18 server-time timestamps | 0.5, REQ-15 |
| T3 glyph and emoji icons | 2 (Icon, PlatformIcon), REQ-02 |
| T8 FAB overlap | REQ-07 |
| T11–T12 theme contrast and scale | 1.1, REQ-153 |

## Appendix B — Suggested first PR (half a day)

To show visible improvement immediately, before the larger phases:

1. Fix C1, C2, C5 and C12. The header Create button appears, recommendation colours work, and cards lift off the page.
2. Swap sidebar glyphs for lucide icons (`Home, Sparkles, PenSquare, LayoutGrid, CalendarDays, Megaphone, Palette, BarChart3, Workflow, Share2, CreditCard, Settings`).
3. Replace caps platform enums with `PlatformChip` (logo + "Instagram") in the content table.
4. Make `Reveal` progressive (C6).

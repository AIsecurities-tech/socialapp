# SocialMediaApp — Design System v4
## Replaces Section 3 of Master Build Prompt v3
### Direction: JanSamarth-inspired — deep indigo/blue, dense, trust-first

---

## 1. WHY THIS DIRECTION

JanSamarth's visual language works for its purpose (govt lending trust) via: a single authoritative deep-indigo brand color, dense information tiles, visible institutional trust signals (partner logos, verified badges), and clear step-by-step gated flows. Adapting this to a SaaS creative platform:

| Keep | Adapt |
|---|---|
| Deep indigo/blue as sole primary — no competing brand colors | Modern type scale, not govt Times/Arial density |
| Category-tile grid pattern for navigation | Rounded cards + soft elevation instead of hard borders |
| Step-by-step gated flow (eligibility checker → apply) | Same pattern for onboarding, brand setup, content-creation wizard |
| Trust signals (partner/lender logos, verified marks) | Provider logos (OpenAI/Anthropic/Stripe), security badges (SOC2/encryption), audit-trail visibility |
| Dense, information-forward layout | Generous enough whitespace that density reads as "confident," not "cluttered" |

---

## 2. TOKENS

### 2.1 Color

| Token | Value | Usage |
|---|---|---|
| `primary-900` | `#1A1D5C` | Admin header/sidebar, headings on light bg |
| `primary-700` | `#2D3079` | Primary brand color — buttons, active nav, links |
| `primary-500` | `#3F44A8` | Hover states |
| `primary-100` | `#E7E8F5` | Tinted backgrounds, selected tile states |
| `accent` | `#D97706` (amber) | CTAs needing contrast against indigo (upgrade, publish, generate) |
| `success` | `#15803D` | Published, approved, connected |
| `warning` | `#B45309` | Pending, near-limit usage |
| `error` | `#B91C1C` | Failed, disconnected, destructive |
| `neutral-50→950` | Cool gray scale | Backgrounds, borders, text hierarchy |
| Dark mode | `primary-700` → `#4A4FC7` (lighter for contrast), backgrounds `neutral-950/900` | Admin default dark; client app light-default, dark optional |

### 2.2 Typography
- Display/headings: **Inter Display** or **Sora** (modern, authoritative, not govt-serif)
- Body: **Inter**
- Scale: 12/14/16/18/20/24/32/40/56 — slightly denser step-down than typical airy SaaS (matches "dense/trust" brief) but never below 12px body text

### 2.3 Layout Density
- Base spacing unit: 4px (tighter than the typical 8pt-only SaaS grid — allows denser tiles per JanSamarth reference)
- Card padding: 16–20px (not 32px+) — more information per viewport
- Border: 1px solid `neutral-200` (light) / `neutral-800` (dark) — visible structure, not borderless "floating" cards

### 2.4 Trust Components (new — required across surfaces)
- **Trust strip**: logo row of AI providers powering the platform + security certifications, shown on Landing footer and Client Settings→Security
- **Verified badge**: small indigo-outlined check badge for connected social accounts, verified brands
- **Audit trail visibility**: timestamped activity log visible to client (not just admin) for approvals/publishes — reinforces trust
- **Category tile**: bordered card, icon top-left, title, one-line description, indigo left-accent bar on hover/active — used for Create module, Admin nav groups

---

## 3. PER-SURFACE APPLICATION

### 3.1 Landing (Public)
- Hero: deep indigo background OR indigo headline on white — not full-bleed gradient hype; confident, institutional
- **Category-tile grid** replaces generic feature-icon-grid: "Create Content / Manage Brand / Schedule & Publish / Track Results" as 4 large tiles (mirrors JanSamarth's loan-category tiles)
- Trust strip above footer: AI provider logos, "SOC2-ready," "Data encrypted at rest," Stripe/payment security badge
- Pricing: dense comparison table (not 3 floating cards) — matches trust-first density

### 3.2 Login / Signup (Client)
- Single column, white/neutral-50 background, indigo primary button
- Trust microcopy under form: "Your data is encrypted. We never post without your approval."
- No dense tiles here — this surface stays minimal by design (JanSamarth's own eligibility entry point is also a simple form, not tile-dense)

### 3.3 Client App (Post-login)
- Sidebar: indigo-900 background, white text, active item = indigo-100 pill
- **Create hub**: category-tile grid (Caption & Copy / Visual Content / Video / Structured Content) — direct JanSamarth pattern reuse
- Dashboard: dense stat tiles (usage, scheduled posts, pending approvals, connected accounts) in a 4-column dense grid, not sparse hero-stat cards
- Content creation flow: **stepper component** (Intent → Brand Context → Generate → Review → Approve → Schedule) — directly mirrors JanSamarth's eligibility-checker stepper
- Approval/audit trail visible per content item (who approved, when)

### 3.4 Admin App
- Darkest surface: `primary-900`/`neutral-950` sidebar, dense data tables, indigo accent for active states
- Category-tile grouping for nav sections (Users & Workspaces / AI Platform / Billing / Content Platform / Operations) — same tile component as client Create hub, reinforcing one design system
- Provider/credential cards show verified badge + masked key + last-rotated timestamp (trust-first density)

### 3.5 Admin Login
- Visually heaviest indigo (near `primary-900` full background, not just accent) + amber accent divider — clearly distinct from client login
- MFA step styled as a second stepper stage, not a separate page — reinforces stepper pattern used everywhere else
- No marketing content, no trust strip — pure authentication, dense security messaging ("This session is logged and audited")

---

## 4. COMPONENT LIST TO BUILD (Phase 0.5, `packages/design-system`)

- Button (primary/secondary/ghost/destructive), Input, Select, Textarea
- **CategoryTile** (new, reused across Landing/Client Create/Admin nav)
- **Stepper** (new, reused across onboarding/content flow/admin MFA)
- **TrustStrip**, **VerifiedBadge**, **AuditLogRow** (new)
- Table (dense variant default), Card, Modal, Toast, Tabs, Badge, Skeleton loader
- StatTile (dense dashboard grid)

---

## 5. EXIT CRITERIA (Phase 0.5, updated)

- [ ] Indigo token set compiled to CSS variables, consumed by Landing/Client/Admin builds
- [ ] CategoryTile + Stepper components built and reused in ≥2 surfaces each (proves reuse, not duplication)
- [ ] Admin login visually distinguishable from client login in a side-by-side screenshot review
- [ ] Trust strip renders real provider/security logos (no placeholder logos in final build)
- [ ] Lighthouse ≥ 90 despite denser layout (contrast ratios checked — dense ≠ inaccessible)
- [ ] Playwright visual-regression baseline captured per surface with new tokens

---

## NEXT STEP
Want me to (a) generate an actual HTML/CSS mockup artifact of the Landing hero + Client dashboard in this indigo/dense style so you can see it before committing, or (b) go straight to building the token file + CategoryTile/Stepper components as code?

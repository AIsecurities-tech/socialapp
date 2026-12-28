# SocialApp — Implementation Status

Tracked against `SocialMediaApp_Master_Build_Prompt_v5_FULL_PHASES.md`
(including **Addendum v5.1**, Sections E–H).

**Legend** — ✅ Done & verified · 🟡 Partial · ⬜ Not started · 🔒 Blocked on an
external service/credential

_Last updated: 2026-09-23_

> **Naming** — the product is **SocialApp**. It was previously called Atelier;
> the rename covered visible strings, the npm workspace scope (`@socialapp/*`),
> CSS keyframes, global singletons, storage keys, cookie names, and container
> names. Two things are deliberately unchanged, both documented where they live:
> the repository folder (`atelier/`, a filesystem path rather than the app name)
> and the Docker Compose project and volume keys (renaming those orphans the
> existing database volume — see the note at the top of
> `docker-compose.infra.yml`).

---

## Current verification snapshot

| Check | Result |
|---|---|
| `npm run typecheck` | ✅ pass (web + admin) |
| `npm run lint` | ✅ pass (web + admin) |
| `npx prisma validate` | ✅ valid |
| `scripts/probe-routes.ps1 -Target client` | ✅ **28/28** pages + APIs render 200 |
| `scripts/probe-routes.ps1 -Target admin` | ✅ **44/44** pages + APIs render 200 |
| `scripts/probe-mutations.ps1` | ✅ **33/33** writes persist, guards hold |
| `scripts/probe-auth-pages.ps1` | ✅ **12/12** auth pages + OAuth gating |
| `scripts/probe-social-signin.ps1` | ✅ **14/14** readiness, refusal, callback defences |
| `scripts/probe-oauth-redirect.ps1` | ✅ **49/49** authorize redirect, PKCE, nonce, cookie flags |
| `scripts/verify-generation-success.mts` | ✅ **11/11** caption + image success path |
| `scripts/probe-generation.ps1` | ✅ failure path classified, fails on attempt 1 |
| `GET /api/health` (web) | ✅ 200 — database + redis ok |
| `GET /api/health` (admin) | ✅ 200 — database ok |
| Client login → dashboard | ✅ verified live |
| Admin login → overview | ✅ verified live |

Playwright suites (`npm run test:e2e`, `npm run test:e2e:admin`) have **not**
been re-run since the navigation and landing rework; several selectors target
markup that changed. Re-running and updating them is the next verification task.

---

## Generation pipeline — current truth

The caption and image pipelines are complete and verified in **both**
directions.

**Success path** — proved by `scripts/verify-generation-success.mts`, which runs
the router against the Mock adapter (only reachable with `NODE_ENV=test` and
`ALLOW_MOCK_PROVIDERS=true`), then restores the database:

- caption returns content, records provider + latency, debits exactly 1 credit
- image returns a media URL, debits exactly 5 credits
- both write `AIRequest` = `SUCCESS` with a persisted `AIResponse`

**Failure path** — proved by `scripts/probe-generation.ps1`:

- a missing key resolves to `PROVIDER_NOT_CONFIGURED`, not a vague retryable error
- the job is terminal on **attempt 1** instead of burning 5 retries
- the post lands in `FAILED`; no variant, media, or credit spend is recorded

**Two defects were found and fixed during this verification:**

1. `recordHealth()` spread a `latencyMs` key into `ProviderHealth.create`, but
   that column is `avgLatencyMs`. On the failure path the call was wrapped in
   `.catch()` so it was silently swallowed; on the success path it was not, so
   **every successful generation would have thrown and been recorded as failed.**
   Fixed by destructuring the delta and maintaining a real running average.
   Telemetry is now also `.catch()`-guarded on success, so a lost health sample
   can never discard output the user has already been served.
2. Providers threw a bare `ProviderError` for a missing key, so the router could
   not distinguish "misconfigured" from "tried and failed". All three adapters
   now throw `ProviderNotConfiguredError`, and the router reports which
   environment variables are missing.

**Still blocked:** a live third-party call needs a real key. With none set, the
app is honest rather than broken — `GET /api/ai/readiness` reports per-operation
readiness and the `GenerationReadiness` banner warns before a doomed attempt.

---

## Social sign-in — ✅ implemented

Google, Facebook, and Outlook sign-in are complete: authorization-code flow with
PKCE, JWKS-verified ID tokens, identity linking, and tenant provisioning.

They remain **switched off until credentials are added**, which is a
configuration state rather than missing work. The login screen reads
`GET /api/auth/oauth/providers` and renders each provider enabled or disabled
from that. Setup instructions, including the exact redirect URIs to register, are
in **[SOCIAL_SIGNIN_SETUP.md](./SOCIAL_SIGNIN_SETUP.md)**.

**Account matching**, in order:

1. Provider subject already linked → sign in. Keyed on the provider's immutable
   subject id, so it survives an email change at the provider.
2. Provider asserts a **verified** email matching a local account → link, sign in.
3. Verified email, no local account → provision user, workspace, owner
   membership, FREE subscription, credit grant, and first brand in one
   transaction, gated by `client.self_serve_signup`.
4. No email, or unverified → refused with an explanation.

Step 4 matters: auto-linking on an unproven address is a standard
account-takeover route. Google supplies `email_verified`; Microsoft is only
trusted when it supplies `xms_edov`; Facebook only releases an address it has
already confirmed.

**Enforced controls**

| Control | Mechanism |
|---|---|
| Callback CSRF | `state`, compared in constant time |
| Code interception | PKCE `S256` |
| ID token replay | `nonce` bound to the flow cookie |
| Token forgery | JWKS signature plus `aud` and `iss` checks |
| Flow tampering | HMAC-signed, HttpOnly, single-use flow cookie, 10-minute TTL |
| Open redirect | Post-login destination must be a same-origin relative path |
| Facebook token replay | `appsecret_proof` on Graph calls |
| Lockout | The last remaining sign-in method cannot be disconnected |

Connections are managed at **Settings → Security**, which also renders for
accounts that have no password because they were created through a provider.
Every sign-in, link, unlink, and social signup writes an `AuditLog` row.

New in the schema: `UserIdentity` + `IdentityProvider` enum, migration
`20260923071656_social_sign_in_identities`.

---

## Addendum Section F — Landing website (17 required sections)

| # | Section | Status | Where |
|---|---|---|---|
| 1 | Navigation | ✅ | sticky header, wraps on mobile |
| 2 | Hero | ✅ | animated lifecycle panel, capability checklist |
| 3 | Product overview | ✅ | `#overview` + animated count-up stats |
| 4 | Features | ✅ | `#features` — interactive showcase, 7 illustrated surfaces |
| 5 | How It Works | ✅ | `#how-it-works`, 5 steps |
| 6 | AI capabilities | ✅ | `#ai-capabilities`, 4 modules with per-group blurbs |
| 7 | Content workflow | ✅ | `#content-workflow`, 5 stages |
| 8 | Platform integrations | ✅ | `#integrations` — generation/publishing toggle, 7 cards |
| 9 | Pricing | ✅ | `#pricing` — plan cards ⇄ full comparison table |
| 10 | Testimonials / social proof | ✅ | `#testimonials` — rotating carousel, DB-backed |
| 11 | FAQ | ✅ | `#faq`, animated disclosure |
| 12 | About Us | ✅ | `#about` + expanding principles grid |
| 13 | Contact Us | ✅ | `#contact` — working, persisted |
| 14 | Book Demo | ✅ | `#book-demo` — working, persisted |
| 15 | Final CTA | ✅ | accent band |
| 16 | Footer | ✅ | 4 grouped columns |
| 17 | Quick Links | ✅ | all 10 present, 0 broken anchors |

Also retained: TrustStrip, the capability marquee, and the Platform-integrity
section.

**Motion and illustration**

- `components/landing/Reveal.tsx` — IntersectionObserver fade-up; falls back to
  visible when the API is missing
- `components/landing/FeatureFrames.tsx` — seven inline-SVG schematic previews
  (caption, image, calendar, approval, brand, automation, analytics). Diagrams,
  not screenshots, so nothing implies output the deployment has not produced. No
  external image assets.
- `components/landing/LandingExtras.tsx` — count-up stats, capability marquee,
  cycling hero lifecycle
- `components/landing/Sections.tsx` — integrations showcase, pricing switcher,
  testimonial carousel, principles grid
- Every animation is decorative and neutralised by
  `@media (prefers-reduced-motion: reduce)`; `.reveal` is forced visible there so
  content can never be left hidden.

**Honesty note on the stats strip:** the four figures are counts of things that
exist in the product (4 modules, 40+ presets, 7 platforms, 5 workflow states) —
not usage or customer numbers, which this deployment has no basis to claim.

---

## Navigation (Addendum Section G) — ✅ complete

Ten top-level groups, one navigation system, every item resolving to a real
screen: **Home · Create · Content · Calendar · Automation · Brand · Social
Accounts · Analytics · Billing · Settings**.

Defined once in `apps/web/src/lib/navigation.ts`. Sub-views use query
parameters (`?tab=`, `?status=`, `?view=`) rather than ~40 extra route files.

**Sidebar design** (reworked against the supplied reference)

- icon tile + label + chevron that rotates when open
- sub-items hang off a visible tree connector (vertical rail, per-row elbow)
- the group owning the current page arrives expanded; longest-href match wins,
  so `/dashboard/create/video` resolves to Create and not Home
- expanding is a **separate control** from navigating, so opening a group never
  moves the user
- collapsible to an icon rail with a hover/focus flyout per group; the state
  persists in `localStorage` and is read after mount to avoid a hydration
  mismatch
- profile block on top (role above name), section label above the group list
- **no item counts** on submenus

The admin panel uses the same pattern via `AdminNav` + `AdminSidebarShell`.

---

## Addendum Section E — Super Admin surfaces (22 surfaces)

| Group | Surface | Status |
|---|---|---|
| Operations | Overview | ✅ |
| Operations | Users & workspaces | ✅ |
| Operations | Content oversight | ✅ read-only, cross-workspace |
| Operations | Background jobs | ✅ queue depth, worker signal, retry |
| Operations | Platform analytics | ✅ provable aggregates only |
| Operations | Audit log | ✅ |
| AI platform | AI providers | ✅ (add/rotate keys 🔒) |
| AI platform | AI routing | ✅ per-plan primary + 2 fallbacks |
| AI platform | Prompt management | ✅ append-only versions + rollback |
| AI platform | Content templates | ✅ create / list / delete |
| AI platform | System health | ✅ live DB, Redis, worker, provider probes |
| AI platform | API management | ✅ credential presence + tests |
| Commercial | Plans & billing | ✅ |
| Commercial | Usage & cost | ✅ |
| Commercial | Credits | ✅ serializable adjustments, overdraw refused |
| Growth | Contact requests | ✅ |
| Growth | Testimonials | ✅ publish gate |
| Platform | Design & branding | ✅ + **scoped reset to defaults** |
| Platform | Feature flags | ✅ enforced at runtime |
| Platform | System configuration | ✅ typed, validated |
| Platform | Security settings | ✅ honest posture report |
| Platform | Administrators | ✅ self-modify + last-super-admin guards |

Still open: admin MFA ⬜, session revocation ⬜, credential rotation 🔒,
versioned theme publish/rollback ⬜.

**Design & branding reset** (`POST /api/theme`, `scope`):

| Scope | Restores |
|---|---|
| `all` | every token |
| `colors` | the six palette colours |
| `fonts` | display + body font |
| `shape` | corner radius |
| `identity` | site name, tagline, favicon, logo |

Scoped rather than all-or-nothing so resetting fonts cannot silently discard a
palette. Each section shows Default/Customised, each changed field carries a dot,
and each colour offers a one-click revert. Requires `SUPER_ADMIN` and writes
`ACTIVE_THEME_RESET` to the audit log with the scope. Defaults live in
`apps/admin/src/lib/theme-defaults.ts`, kept in step with
`apps/web/src/theme-constants.ts`.

---

## Feature flags — enforced, not decorative

| Key | Enforced in |
|---|---|
| `client.automation` | `GET`/`POST /api/automations` |
| `client.bulk_generation` | `POST /api/ai/bulk-generate` |
| `client.image_generation` | `POST /api/ai/images/generate` |
| `client.self_serve_signup` | `POST /api/auth/signup` |
| `platform.landing_testimonials` | landing testimonials section |
| `platform.maintenance_banner` | landing maintenance banner |
| `client.direct_publishing` | reserved; publishing is blocked regardless |

A flag row that does not exist resolves to the caller's declared fallback, and a
database error never silently *enables* a capability.

---

## Addendum Section H — "Instantly Create" modules

| Module | Status | Screen |
|---|---|---|
| H.1 Copy & Content | ✅ | `/dashboard/content/create` (+ `?preset=`) |
| H.2 Visual Content | ✅ | `/dashboard/content/creative` |
| H.3 Video | ✅ | `/dashboard/create/video` — 8 presets |
| H.4 Structured Content | ✅ | `/dashboard/create/structured` — 6 presets |

Video produces the *written* assets a shoot needs (concepts, scripts, hooks,
shot lists, voiceover, subtitles). It does not render video files, and the page
says so rather than implying otherwise.

---

## Performance

### The headline finding

Most of the perceived slowness was `next dev`. Measured on the same machine,
warm, via `scripts/measure-pages.ps1`:

| Path | `next dev` | production build | HTML |
|---|---|---|---|
| `/` | 347 ms | **14 ms** | 150 KB |
| `/login` | 120 ms | **4 ms** | 10 KB |
| `/dashboard` | 262 ms | **7 ms** | 10 KB |
| `/dashboard/content` | 321 ms | **12 ms** | 10 KB |
| `/dashboard/billing` | 340 ms | **6 ms** | 10 KB |
| `/dashboard/create` | 323 ms | **6 ms** | 10 KB |

Roughly a 25–50x difference. `next dev` compiles each route on demand and caches
no renders, so it is not a useful signal about production speed. Always measure
`npm run build:web ; npm run start:web`.

Build output confirms the caching fix landed: `/` is now **prerendered static
with a 1-minute revalidate**, not re-rendered per request. Shared first-load JS
is **102 kB**, and the heaviest route (`/dashboard/content/creative`) is 116 kB.

Dashboard pages return ~10 KB of HTML because they are client components that
fetch their data from `/api/*` after mount — the initial document is a shell, and
the data arrives over XHR.

### Four real defects found and fixed

1. **Duplicate render-blocking font request.** `globals.css` re-imported Google
   Fonts via `@import` *after* the `@tailwind` rules — invalid placement, and a
   second blocking round trip to `fonts.googleapis.com` + `fonts.gstatic.com` on
   top of the `<link>` already in `layout.tsx`. Removed from both apps; the admin
   app now requests its fonts from the document head instead.
2. **Theme queried twice per request.** `generateMetadata()` and `RootLayout()`
   each called `getTheme()`. Wrapped in React `cache()` — one query per request.
3. **Landing page never cached.** `export const dynamic = "force-dynamic"`
   re-rendered the marketing page on every hit. Now `revalidate = 60`; an admin
   change to a flag, testimonial, or setting appears within a minute.
4. **Theme variables after the font link.** The inline `<style>` block now
   precedes the stylesheet link so first paint uses the real palette.

### Remaining known costs, in order of likely impact

- The landing page ships ~150 KB of HTML as one long document with 17 sections.
  It is prerendered so the server cost is negligible, but splitting the
  below-the-fold half behind `next/dynamic` is the next lever if it matters.
- Fonts are still fetched from Google because the family is admin-selectable at
  runtime, which rules out `next/font`'s build-time API. Self-hosting the twelve
  allowed families would remove the last third-party request.
- Every `/dashboard/*` route is dynamic by necessity (per-user data).
- A stale `.next` directory left over from a dev run makes `next start` throw
  `Cannot find module './NNNN.js'`. Delete `apps/web/.next` before building for
  production.

---

## Known blocked items (need credentials or a provider account)

| Item | Unblocks with |
|---|---|
| Live text/image generation | `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `REPLICATE_API_TOKEN` |
| Stripe Checkout + invoices | `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` |
| Social publishing | Approved Meta/LinkedIn/TikTok apps + encrypted token storage |
| Media on S3 + CDN | S3 credentials |
| Outbound email (invites, resets, notifications) | A transactional email provider |
| Terraform / CI deploy | AWS account + GitHub Actions secrets |

Every one of these fails **closed** today with an explicit message. None
fabricate success.

---

## Integrity guarantees currently enforced

1. Workspace, brand, and plan are derived from the signed-in membership — never
   accepted as request fields.
2. No mock or placeholder generation at runtime; mocks require both
   `NODE_ENV=test` and `ALLOW_MOCK_PROVIDERS=true`.
3. A post reaches `PUBLISHED` only after a real platform API confirms it.
4. Credits are written in a serializable transaction alongside usage, and a
   manual adjustment that would go below zero is refused.
5. Provider credentials are never accepted from, or returned to, the browser —
   only their presence is reported.
6. Every privileged admin mutation writes an audit event in the same transaction.
7. A configuration failure is terminal, not retried, and names what is missing.
8. Capabilities that are switched off render as visibly unavailable rather than
   as controls that quietly do nothing.

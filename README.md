# SocialApp Platform - Phase 2 Architecture

SocialApp is a Next.js monorepo for AI-assisted social media marketing. It gives a business workspace a public acquisition site, a client content and publishing workspace, and a separate audited admin control panel. 

The application has been overhauled for **Performance and Scalability (Phase 2)**, upgrading its core foundations to use React Server Components, Database indexing, and Redis caching.

## Product Surfaces

| Surface | App | URL | Authentication |
|---|---|---|---|
| Landing website | `apps/web` | http://localhost:3000/ | Public |
| Client login | `apps/web` | http://localhost:3000/login | Client session |
| Client portal | `apps/web` | http://localhost:3000/dashboard | Client session |
| Admin login | `apps/admin` | http://localhost:4000/login | Admin session |
| Admin panel | `apps/admin` | http://localhost:4000/dashboard | Admin session |

The client and admin applications use separate session cookies and separate database models. A client login cannot authenticate an `AdminUser`, and an admin login cannot be used as a client workspace session.

## Local Requirements

- Windows PowerShell
- Node.js and npm
- Docker Desktop for PostgreSQL and Redis
- A configured root `.env` file

The repository intentionally uses non-default host ports:

| Dependency | Host port |
|---|---:|
| PostgreSQL | `55432` |
| Redis | `63790` |

## First-Time Setup

From the repository root:

```powershell
npm install --legacy-peer-deps
npm run setup
```

`npm run setup` starts the infrastructure containers, generates Prisma Client, applies migrations, and seeds plans, AI providers, routing rules, demo workspaces, and the super-admin account.

There is one root `.env` file used by both Next.js apps. Do not create per-app `.env` files.

## Start the Platform

Run each long-lived process in its own PowerShell terminal:

```powershell
npm run dev:web       # public site and client portal: http://localhost:3000
npm run dev:admin     # admin panel: http://localhost:4000
npm run worker        # BullMQ generation and publishing worker
```

Or use the Windows helper:

```powershell
npm run start:all
npm run stop:all
```

Health checks:

```powershell
curl http://localhost:3000/api/health
curl http://localhost:4000/api/health
```

## Development Credentials

Credentials are read from `.env`. The seed requires passwords of at least 12 characters and does not provide a weak fallback.

| Account | Email | Password |
|---|---|---|
| Client demo owner | `owner@bellavista.test` | value of `SEED_DEMO_PASSWORD` |
| Super admin | `admin@socialapp.app` | value of `SEED_ADMIN_PASSWORD` |

Never reuse local seed credentials in a shared or production environment.

---

## 1. Public Landing Website
The public site is served by `apps/web` at `/`.
- Product overview: `#overview`
- Features: `#features`
- Pricing: `#pricing`
- Testimonials: `#testimonials`
- FAQ: `#faq`
- Contact: `#contact`

---

## 2. Client Portal (Authenticated)
Client login is available at `/login`. It uses email/password authentication and creates a signed, HttpOnly client session.

### Client Primary Navigation
| Menu | Route | Responsibility |
|---|---|---|
| **Overview** | `/dashboard` | Workspace totals, pipeline, activity, and create shortcut |
| **Getting Started** | `/dashboard/getting-started` | Onboarding checklist for workspace setup |
| **Recent Activity** | `/dashboard/activity` | Workspace audit activity |
| **AI Marketing** | `/dashboard/ai-marketing` | Business profile and intent-driven marketing workflows |
| **Create** | `/dashboard/create` | Content, creative, video, carousel, advertisement, and repurposing |
| **Content** | `/dashboard/content` | Server-Side paginated library for Drafts, Review, Approved, Scheduled |
| **Calendar** | `/dashboard/calendar` | Month, week, and list scheduling views |
| **Automation** | `/dashboard/automation` | Automations, recipes, and run history |
| **Brand** | `/dashboard/brand` | Brand intelligence, assets, guidelines, and analyzer |
| **Social Accounts**| `/dashboard/social` | Connected accounts, platforms, and connection status |
| **Analytics** | `/dashboard/analytics` | Performance, audience, and content results |
| **Billing** | `/dashboard/billing` | Current plan, usage, upgrade, credits, and billing history |
| **Settings** | `/dashboard/settings` | Profile, security, notifications, workspace, and preferences |

---

## 3. Admin Control Panel
Admin login is available at `http://localhost:4000/login`. It uses the `AdminUser` table, creates a separate signed session, updates `lastLoginAt`, and writes an `ADMIN_LOGIN` audit record.

### Admin Navigation
**Operations:**
- `/dashboard` - platform totals and control-plane status
- `/users` - users and workspaces, including support actions
- `/content` - global content oversight
- `/jobs` - background job and queue monitoring
- `/analytics` - platform analytics
- `/audit` - administrative audit log

**AI Platform:**
- `/providers` - AI provider records, capabilities, activity, and health state
- `/routing` - primary and fallback provider routing by operation and plan
- `/prompts` - append-only versioned generation prompts
- `/templates` - industry content templates offered to client workflows

**Commercial & Growth:**
- `/plans`, `/usage`, `/credits`, `/contact-requests`, `/testimonials`

**Platform Configuration:**
- `/design`, `/feature-flags`, `/system`, `/security`, `/admins`

---

## Architectural Enhancements (Phase 2 Performance)

The application now runs significantly faster under load due to major architectural refactoring:

1. **React Server Components (RSC):** Core modules like `/dashboard/content` were fully decoupled from client-side `fetch` waterfalls. The database is now queried concurrently on the server and piped directly into the client.
2. **Database Indices:** Added explicit compound and foreign key indices for `AuditLog`, `AIGenerationRecord`, `AutomationRun`, `Notification`, and `Product` across workspaces and users, resulting in rapid analytical querying.
3. **Redis Caching:** The highly-requested `BusinessContextService` now uses a short-lived workspace cache in Redis, bypassing expensive sequential lookup waterfalls on every AI generation attempt.

## Validation and Testing

```powershell
npm run lint
npm run typecheck
npm run build
npm run validate
```

**End-to-End Test Suites:**
```powershell
npm run test:e2e          # public and client surfaces
npm run test:e2e:admin    # admin surface
npm run test:e2e:all      # both suites
npm run verify            # PowerShell route, auth, and mutation sweep
```

## Repository Layout

```text
apps/web       Public website, client authentication, workspace UI, APIs, worker entrypoint
apps/admin     Separate admin authentication and control panel
packages/core  Shared auth, AI, and domain logic, including Redis caching
packages/db    Prisma schema, migrations, client, and seed scripts
packages/design-system Shared Tailwind preset and UI primitives
tests          Public and client Playwright coverage
tests-admin    Admin Playwright coverage
scripts        PowerShell and TypeScript probes, diagnostics, and startup helpers
```

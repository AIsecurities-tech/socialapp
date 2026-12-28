# SocialApp — Runbook

How to start, verify, and troubleshoot the application locally.

---

## 1. Login credentials

Created by `npm run db:seed` from the values in `.env`.

| Surface | URL | Email | Password |
|---|---|---|---|
| Admin (Super Admin) | http://localhost:4000 | `admin@socialapp.app` | `SocialAppAdmin!2026` |
| Client app | http://localhost:3000 | `owner@bellavista.test` | `SocialAppDemo!2026` |

Additional seeded client owners (same password, `SocialAppDemo!2026`):

`owner@ironcore.test` · `owner@luxeandco.test` · `owner@harborview.test` · `owner@northside.test`

> These are local development credentials defined in `.env`
> (`SEED_ADMIN_PASSWORD`, `SEED_DEMO_PASSWORD`). Change them before any shared
> or public deployment. The seed refuses weak or placeholder passwords.

---

## 2. First-time setup

```powershell
cd atelier
npm install --legacy-peer-deps
npm run setup          # starts Postgres + Redis, generates client, migrates, seeds
```

`npm run setup` is equivalent to:

```powershell
npm run infra:up          # docker compose -f docker-compose.infra.yml up -d
npm run db:generate       # prisma generate
npm run db:migrate:deploy # apply committed migrations
npm run db:seed           # plans, providers, routing, demo tenants, super admin
```

---

## 3. Start the application

Three processes. Run each in its own terminal from `atelier/`:

```powershell
npm run dev:web      # client + public site → http://localhost:3000
npm run dev:admin    # admin panel          → http://localhost:4000
npm run worker       # BullMQ generation/publishing workers
```

PostgreSQL and Redis run in Docker with `restart: unless-stopped`, so they come
back automatically after a Docker or host restart. Only the three Node processes
above need to be started again.

### Verify it is up

```powershell
curl http://localhost:3000/api/health    # {"status":"ok","checks":{"database":"ok","redis":"ok"}}
curl http://localhost:4000/api/health    # {"status":"ok","checks":{"database":"ok"}}
```

Both return HTTP 503 when a dependency is unreachable, so they are safe to use
as a load-balancer health check.

---

## 4. Ports

| Service | Port | Notes |
|---|---|---|
| Client + public site | 3000 | `apps/web` |
| Admin panel | 4000 | `apps/admin` |
| PostgreSQL | **55432** | Non-default on purpose |
| Redis | **63790** | Non-default on purpose |

PostgreSQL and Redis use non-standard host ports so they cannot collide with an
already-installed local PostgreSQL (5432) or another project's Redis (6379).

---

## 5. Environment configuration

There is **one** env file: `atelier/.env` (git-ignored). `atelier/.env.example`
is the committed template.

Both Next.js apps run with their own directory as the working directory, so Next
would normally only read `apps/<app>/.env`. `atelier/load-root-env.js` is
required from each app's `next.config.js` to load the root `.env` before any
request is served. The real process environment always takes precedence, so CI
and test overrides stay authoritative.

> If you add a variable, add it to `.env` and `.env.example`. Do not create
> per-app `.env` files — that reintroduces configuration drift.

---

## 6. Common commands

```powershell
npm run validate        # lint + typecheck + build (both apps)
npm run test:e2e        # Playwright: public + client surfaces
npm run test:e2e:admin  # Playwright: admin surface
npm run test:e2e:all    # both suites
npm run db:studio       # Prisma Studio
npm run db:reset        # drop, re-migrate, re-seed (destroys local data)
npm run infra:status    # docker compose ps
```

Outside CI the Playwright suites reuse the already-running dev servers, so start
`dev:web` / `dev:admin` first.

---

## 6.1 Verification scripts

All of these need `dev:web`, `dev:admin`, and `worker` running, and read the
seeded credentials from `.env`.

```powershell
# Every page and API renders 200 behind a real session
powershell -NoProfile -File scripts/probe-routes.ps1 -Target client   # 28 checks
powershell -NoProfile -File scripts/probe-routes.ps1 -Target admin    # 44 checks

# Every write path persists, and each authorization guard holds
powershell -NoProfile -File scripts/probe-mutations.ps1               # 33 checks

# Full sweep: public sections, guards, both apps, cross-surface boundary
npm run verify
```

### Social sign-in checks

```powershell
# Pages render, readiness is honest, CSRF/PKCE/open-redirect defences hold
powershell -NoProfile -File scripts/probe-auth-pages.ps1      # 12 checks
powershell -NoProfile -File scripts/probe-social-signin.ps1   # 14 checks
```

`probe-social-signin.ps1` adapts to your configuration: with no credentials it
verifies the honest-refusal path, and with credentials present it verifies the
authorize redirect. Either way it checks the callback defences.

To exercise the *configured* branch without registering a real OAuth app, start
the dev server with placeholder credentials and inspect the redirect:

```powershell
$env:AUTH_GOOGLE_CLIENT_ID='probe-id'; $env:AUTH_GOOGLE_CLIENT_SECRET='probe-secret'
$env:AUTH_FACEBOOK_CLIENT_ID='probe-id'; $env:AUTH_FACEBOOK_CLIENT_SECRET='probe-secret'
$env:AUTH_MICROSOFT_CLIENT_ID='probe-id'; $env:AUTH_MICROSOFT_CLIENT_SECRET='probe-secret'
npm run dev:web

powershell -NoProfile -File scripts/probe-oauth-redirect.ps1  # 49 checks
```

That asserts each provider gets `state`, a PKCE `S256` challenge, a `nonce` for
the OIDC providers, the correct `redirect_uri`, and an HttpOnly SameSite=Lax flow
cookie — and that neither the PKCE verifier nor the client secret leaks into the
redirect or the cookie. Restart without those variables afterwards.

See **[SOCIAL_SIGNIN_SETUP.md](./SOCIAL_SIGNIN_SETUP.md)** to enable it for real.

### Generation-specific checks

```powershell
# Is generation configured at all, and why not? (read-only, no keys printed)
npx tsx --env-file-if-exists=.env scripts/diagnose-generation.mts

# Failure path: queue a real caption + image job and report how each resolved
powershell -NoProfile -File scripts/probe-generation.ps1

# Success path, without a paid key. Routes through the Mock adapter, then
# restores the provider, the routing rules, and the credit balance.
npx tsx --env-file-if-exists=.env scripts/verify-generation-success.mts
```

`verify-generation-success.mts` sets `NODE_ENV=test` and
`ALLOW_MOCK_PROVIDERS=true` **for its own process only** — the Mock adapter stays
unreachable from the running apps. It cleans up in a `finally` block, so an
interrupted run still restores state. Re-run
`diagnose-generation.mts` afterwards if you want to confirm.

### Page timings

```powershell
powershell -NoProfile -File scripts/measure-pages.ps1
# Against a production build (the numbers that actually matter):
#   npm run build:web ; npm run start:web
#   $env:MEASURE_BASE = 'http://localhost:3000'
```

`next dev` compiles per route and caches no renders, so dev figures are only
useful as relative comparisons.

---

## 7. Troubleshooting

### Login fails, or pages error with `Environment variable not found: DATABASE_URL`
The app is not reading the root `.env`.
1. Confirm `atelier/.env` exists.
2. Confirm `apps/web/next.config.js` and `apps/admin/next.config.js` both call
   `require("../../load-root-env").loadRootEnv()`.
3. Restart the dev server — `next.config.js` is only read at startup.

### `Can't reach database server`
```powershell
npm run infra:status
npm run infra:up
```
Confirm `DATABASE_URL` points at `127.0.0.1:55432` (not `postgres:5432`, which
only resolves inside Docker Compose).

### `EPERM: operation not permitted, rename ... query_engine-windows.dll.node`
A running Node process holds the Prisma engine. Stop `dev:web`, `dev:admin`, and
`worker`, then re-run `npm run db:generate`. On Windows, terminal closure does
not always kill child processes — verify with:

```powershell
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -like '*atelier*' } |
  Select-Object ProcessId, CommandLine
```

### `SEED_ADMIN_PASSWORD must be explicitly set to a strong value`
The seed rejects absent, short (<12 char), or placeholder passwords. Set
`SEED_ADMIN_PASSWORD` and `SEED_DEMO_PASSWORD` in `.env`.

### Port already in use
```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen |
  Select-Object OwningProcess
```

### Generation returns "No eligible AI provider is configured"
Expected with no provider key. Generation fails closed by design — it never
substitutes placeholder output. Add `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or
`REPLICATE_API_TOKEN` to `.env` and restart `dev:web` + `worker`.

Two things make this diagnosable rather than mysterious:

- `GET /api/ai/readiness` reports readiness per operation, and the client
  screens show a banner before you spend a click on a request that cannot work.
- The job is terminal on **attempt 1** rather than retried five times, and the
  stored error names the missing environment variables.

Run `scripts/diagnose-generation.mts` to see the whole chain — providers, key
presence, per-plan routing rules, recent jobs — in one output.

### The site feels slow
Check in this order:

1. **Are you on `next dev`?** It compiles each route on first request and caches
   no renders. Compare against `npm run build:web ; npm run start:web`.
2. **Worker or Redis down?** A stalled queue makes generation screens wait.
   `npm run infra:status`, and check the admin **System health** page.
3. **Font requests.** Fonts come from Google because the family is
   admin-selectable at runtime. A slow network shows up as late text swap; the
   `display=swap` setting keeps text visible meanwhile.
4. **Measure rather than guess:** `scripts/measure-pages.ps1`.

If a *specific* page is slow, its API is the first suspect — every
`/dashboard/*` route fetches live per-workspace data.

### A theme change made the UI unusable
Reset it from the admin **Design & branding** page. Each section has its own
**Reset to default** (colours, typography, shape, identity) plus **Reset
everything** in the header. Resets are immediate, saved, and audited as
`ACTIVE_THEME_RESET`. Requires `SUPER_ADMIN`.

---

## 8. Full Docker path (optional)

`docker-compose.yml` builds and runs everything in containers. It overrides
`DATABASE_URL`/`REDIS_URL` with Compose service hostnames, so it works alongside
the host-oriented `.env`:

```powershell
docker compose up --build
```

Use `docker-compose.infra.yml` (database + cache only) for day-to-day
development — it is faster and keeps hot reload.

---

## 9. Social OAuth Providers Setup

To enable social publishing, you must register OAuth applications with the respective platforms and populate `.env`.

### General Requirements
- `OAUTH_TOKEN_ENCRYPTION_KEY`: Must be a 32-byte Base64-encoded string for at-rest token encryption. 
  Generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`

### Meta (Facebook & Instagram)
1. Go to [Meta for Developers](https://developers.facebook.com/).
2. Create an App (Business type).
3. Add products: **Facebook Login for Business**.
4. Set Valid OAuth Redirect URIs to your `META_REDIRECT_URI` (e.g., `http://localhost:3000/api/social/meta/callback`).
5. Copy App ID to `META_CLIENT_ID` and App Secret to `META_CLIENT_SECRET`.
6. Ensure required permissions: `pages_manage_posts`, `pages_read_engagement`, `instagram_basic`, `instagram_content_publish`.

### LinkedIn
1. Go to [LinkedIn Developer Portal](https://developer.linkedin.com/).
2. Create an App.
3. Request access to the **Share on LinkedIn** and **Sign In with LinkedIn** products.
4. Under Auth -> OAuth 2.0 settings, add your `LINKEDIN_REDIRECT_URI`.
5. Copy Client ID to `LINKEDIN_CLIENT_ID` and Client Secret to `LINKEDIN_CLIENT_SECRET`.
6. Required scopes: `w_member_social`, `r_liteprofile`.

### Google (YouTube / Business Profile)
1. Go to [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one.
3. Enable the **YouTube Data API v3** (and Google My Business APIs if applicable).
4. Go to APIs & Services > Credentials > Create Credentials > OAuth client ID.
5. Set Application type to Web application and add your `GOOGLE_REDIRECT_URI`.
6. Copy Client ID to `GOOGLE_CLIENT_ID` and Client Secret to `GOOGLE_CLIENT_SECRET`.

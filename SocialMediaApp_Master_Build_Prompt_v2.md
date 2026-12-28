# SocialMediaApp — Master Build Prompt v2 (Phase-Gated)

## REVIEW SUMMARY — Original Prompt

| Issue | Risk |
|---|---|
| No MVP boundary — 70 sections, all "mandatory" | Scope creep, never ships |
| Phases exist but no exit criteria are machine-checkable | "Done" is subjective |
| Two apps + admin + AI routing + billing + social APIs in parallel | High coordination cost for a startup team |
| No infra-as-code section (Terraform/CI-CD) despite being production SaaS | Manual deploys, drift, no rollback path |
| No cost ceilings on AI/infra spend | Runaway provider costs pre-revenue |
| Social platform API access (Meta, TikTok, LinkedIn) treated as trivial | App review/approval takes weeks–months; blocks Phase 5 |
| No environment strategy (dev/staging/prod) | No safe path to production |
| Security section strong, but no threat model / pen-test gate before launch | Compliance/audit risk |
| No explicit "smallest sellable version" — Create My Month, Automation, Video Studio all bundled in v1 | Delays first paying customer |

**Verdict:** Architecture and security posture are solid. Structure this as an MVP-first, infra-gated roadmap instead of a flat feature list.

---

## GLOBAL ASSUMPTIONS

- Target cloud: **AWS** (primary), architecture portable to GCP/Azure.
- Team: small (assume 2–6 engineers) unless stated otherwise.
- Every phase ends with a **deploy to a real AWS environment** (not local-only) — no phase is "done" until it runs in `dev` AWS account behind CI/CD.
- IaC: **Terraform** for all infra. No manual console changes to prod.
- Secrets: **AWS Secrets Manager**, never `.env` in prod.
- CI/CD: **GitHub Actions** → build/test/plan → manual approval → apply/deploy.

---

## PHASE 0 — Foundations & Infra Baseline

**Objective:** Repo, IaC, environments, CI/CD, and security baseline exist before any feature code.

**Scope**
- Monorepo (`apps/web`, `apps/admin`, `apps/api`, `apps/worker`, `packages/*`)
- Terraform: VPC, RDS PostgreSQL (Multi-AZ later), ElastiCache Redis, S3, ECR, ECS/EKS or App Runner, Secrets Manager, IAM least-privilege roles, CloudWatch log groups
- GitHub Actions: lint → typecheck → test → build → push ECR → terraform plan → manual gate → deploy
- Environments: `dev`, `staging`, `prod` (separate AWS accounts via Organizations if budget allows, else separate VPCs)
- Prisma schema init + migration pipeline
- Auth.js baseline (client) + separate admin auth boundary (session/cookie scoped per app)

**Exit Criteria**
- [ ] `terraform apply` succeeds in `dev` from CI, no manual steps
- [ ] Health endpoint returns 200 from ECS/App Runner behind ALB
- [ ] Secrets never present in repo, CI logs, or container env dumps
- [ ] Rollback: previous ECR image tag redeployable via one pipeline re-run

**Rollback:** Terraform state versioned in S3 + DynamoDB lock; `terraform apply` to last known-good tag.

---

## PHASE 1 — Landing Site + Client Auth (Sellable Shell)

**Objective:** Public site + real signup/login. No AI yet.

**Scope**
- Landing: Hero, Features, Pricing (static tiers, Stripe Checkout links), FAQ, Contact, Book Demo
- Client auth: signup, login, reset password, session, protected `/app` routes
- Workspace + Brand entity created on signup (empty state)
- CloudFront + S3 or Next.js on ECS behind ALB; ACM cert; Route53

**Exit Criteria**
- [ ] Signup → login → protected dashboard round-trip works in `staging`
- [ ] Lighthouse ≥ 90 mobile/desktop
- [ ] `client → /admin` returns 403/redirect (test written, not assumed)

**Rollback:** Blue/green via ECS service revision; CloudFront invalidation on rollback.

---

## PHASE 2 — AI Provider Abstraction + Caption & Copy (First Real AI Value)

**Objective:** One working AI feature, provider-agnostic, cost-tracked. This is your MVP core.

**Scope**
- `AIRequest → RoutingService → ProviderAdapter → Provider` (start with **one** provider, e.g. OpenAI or Anthropic — do not build multi-provider routing until you have ≥2 providers actually configured)
- Brand Brain v1 (business description, tone, audience — manual form, no scraping yet)
- Caption & Copy module: platform, objective, tone → generate → variants → save
- Usage/credit ledger table (`Usage`, `CreditTransaction`) — even if all users get flat free credits initially
- SQS or BullMQ+Redis for generation jobs (avoid synchronous long AI calls in request path)

**Exit Criteria**
- [ ] Real provider call from `staging`, response saved with provider/model/tokens/cost recorded
- [ ] Credit deduction verified end-to-end
- [ ] Failure path (provider timeout) shows true error, not fake success
- [ ] Load test: 20 concurrent generations, no request-path blocking

**Rollback:** Feature-flag the module off; DB migrations must be additive/backward-compatible.

---

## PHASE 3 — Billing (Get to Revenue Before More Features)

**Objective:** Convert real users to paying users before building Image/Video/Automation.

**Scope**
- Stripe subscriptions (skip Razorpay unless India launch is immediate)
- Verified webhooks: `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated/deleted`
- Plan → credit/feature entitlement mapping (config-driven table, not hardcoded)
- Billing UI: current plan, usage, upgrade, invoice history

**Exit Criteria**
- [ ] Webhook signature verification tested with Stripe CLI replay
- [ ] Subscription state never trusted from client — DB is source of truth
- [ ] Downgrade/cancel correctly gates feature access next request

**Rollback:** Webhook handler idempotent (dedupe by event ID) — safe to replay.

---

## PHASE 4 — Image Generation + Creative Studio

**Objective:** Second AI modality, real provider-backed, no fake free-tier images.

**Scope**
- Image provider adapter (Replicate/Runware/etc.) plugged into same routing abstraction from Phase 2
- Creative Studio: template + brand color/logo overlay (start with fixed templates, not full drag-drop editor)
- S3 media storage, lifecycle policy, CloudFront delivery

**Exit Criteria**
- [ ] Free-plan generation test (Section 59 of original prompt) passes against real configured provider — no provider configured = explicit error state, never a placeholder image
- [ ] Media saved with traceable prompt/provider/cost metadata

**Rollback:** Provider adapter swappable via config; disable image module via feature flag if provider fails.

---

## PHASE 5 — Calendar, Approval, Scheduling (No Real Publishing Yet)

**Objective:** Full content lifecycle UI before touching third-party publishing APIs (which have long approval lead times — start those applications in parallel now).

**Scope**
- State machine: `Draft → Review → Approved → Scheduled`
- Calendar (month/week/list), bulk approve
- **Start Meta/TikTok/LinkedIn developer app review process now** — this is the actual bottleneck, not the code

**Exit Criteria**
- [ ] State transitions enforced server-side with audit trail
- [ ] Calendar reflects DB state with no duplicate rendering paths

---

## PHASE 6 — Real Social Publishing (One Platform First)

**Objective:** Ship real publishing for the single platform with fastest API approval (usually LinkedIn or Facebook Page), not all platforms at once.

**Scope**
- OAuth connect/disconnect/refresh, encrypted token storage (KMS-encrypted via Secrets Manager or envelope encryption in RDS)
- `publish()` / `getStatus()` contract from original Section 19
- Failure surfaces truthfully — never mark "published" without provider confirmation

**Exit Criteria**
- [ ] End-to-end: connect account → schedule → real post appears on platform
- [ ] Token refresh tested against expiry

---

## PHASE 7 — Admin App (Parallel Track, Start After Phase 2)

**Objective:** Minimum admin needed to operate the business — not full Section 32 website studio yet.

**Scope (MVP admin only)**
- Separate admin auth + MFA, separate subdomain (`admin.`)
- Users/workspaces list + suspend/enable
- Provider/API credential management (encrypted, masked, test-connection)
- Plans/credits editor
- Basic cost dashboard (AI spend by provider/day)
- Audit log

**Defer to Phase 8+:** Full website design studio (Section 32), prompt versioning UI, feature-flag UI (use env/config flags manually until real need).

**Exit Criteria**
- [ ] `client → admin API` returns 403 (automated test, not manual check)
- [ ] Credential rotation leaves zero plaintext in logs/CloudWatch

---

## PHASE 8+ — Scale Features (Build Only When Revenue Justifies)

Automation engine, Create My Month, Video/Reel studio, multi-provider AI routing with fallback, website design studio, feature flags at scale, multi-region, SOC2 prep.

**Gate to enter Phase 8:** Paying customers using Phases 1–7 daily; do not build these speculatively.

---

## CHANGES FROM ORIGINAL PROMPT

1. Reordered around **revenue-first MVP** (Billing moved to Phase 3, before Image/Video/Automation).
2. Every phase has **AWS-deployed, CI/CD-gated exit criteria** instead of "test from GUI."
3. Multi-provider AI routing/fallback deferred until 2+ providers are actually integrated — avoid building abstraction for a case that doesn't exist yet.
4. Social platform API approval flagged as the real critical-path bottleneck — start applications during Phase 5, not Phase 19.
5. Admin app scoped to operational minimum first; full design-studio/CMS deferred to Phase 8+.
6. Added explicit rollback mechanism per phase (Terraform state, ECS blue/green, idempotent webhooks, feature flags).
7. Removed "build everything as mandatory" framing — added a scale-gate before speculative features.

---

## NEXT STEP
Confirm target: (a) keep as prompt for an AI coding agent (Claude Code/Cursor) to execute phase-by-phase, or (b) convert into a Terraform + repo scaffold now for Phase 0.

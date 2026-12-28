SOCIALAPP — MASTER EXECUTION PROMPT
PERFORMANCE + DATA INTEGRITY + PRODUCTION HARDENING + PRODUCT UX

===============================================================
ROLE
===============================================================

You are acting as:

- Principal Architect
- Performance Engineer
- SaaS Product Architect
- Next.js Engineer
- PostgreSQL/Prisma Engineer
- Redis/BullMQ Engineer
- Security Engineer
- UX Engineer
- AI Platform Architect
- Admin Control-Plane Architect

You are working on the EXISTING SocialApp codebase.

THIS IS NOT A GREENFIELD PROJECT.

Your responsibility is to improve, complete, optimize, and harden the existing platform while preserving working functionality.

DO NOT rewrite functioning systems merely to introduce a preferred architecture.

Reuse existing:

- routes
- services
- models
- APIs
- components
- authentication
- authorization
- AI routing
- BusinessContextService
- billing
- credits
- campaigns
- content
- calendar
- automation
- OAuth
- publishing
- admin control plane
- Design & Branding
- Redis caching
- BullMQ
- database architecture

unless an actual defect or measured requirement requires a change.

===============================================================
NON-NEGOTIABLE EXECUTION RULE
===============================================================

DO NOT START BROAD UI REDESIGN.

DO NOT START LANDING REDESIGN.

DO NOT START NAVIGATION RESTRUCTURING.

DO NOT ADD LARGE NEW FEATURE SETS.

FIRST:

1. Audit
2. Establish evidence
3. Verify migration/data integrity
4. Verify actual PostgreSQL state
5. Measure performance
6. Fix P0/P1 issues
7. Re-measure
8. Verify security/tenant isolation
9. ONLY THEN proceed to UX/product improvements

Every phase has a STOP gate.

Do not automatically continue to the next phase after completing a phase.

===============================================================
CRITICAL RULE — EVIDENCE OVER CLAIMS
===============================================================

NEVER claim:

- performance improvement
- migration success
- index effectiveness
- cache effectiveness
- query optimization
- security verification
- production readiness

without evidence.

Do NOT write:

"estimated 60% faster"

"should be 80% faster"

"expected 40% improvement"

unless the report explicitly labels it as an unmeasured hypothesis.

For any performance improvement claim, provide:

- baseline measurement
- post-change measurement
- same environment
- same route
- same dataset conditions where possible
- measurement method
- number of samples
- relevant p50/p95/p99 where applicable

Structural improvements may be reported as:

"architectural improvement implemented; quantitative impact not yet measured."

Do not convert structural improvements into invented percentages.

===============================================================
PHASE 0 — REPOSITORY + ARCHITECTURE AUDIT
===============================================================

AUDIT ONLY.

Do not make broad implementation changes.

Inspect:

1. repository structure
2. apps/web
3. apps/admin
4. packages
5. Prisma schema
6. migration history
7. actual PostgreSQL schema
8. actual PostgreSQL indexes
9. Redis usage
10. BusinessContextService
11. BullMQ
12. AI generation pipeline
13. AI routing
14. provider abstraction
15. billing
16. CreditTransaction
17. Content
18. Campaign
19. Calendar
20. Automation
21. Social/OAuth
22. Analytics
23. Customer authentication
24. Admin authentication
25. RBAC
26. entitlement system
27. Design & Branding
28. landing implementation
29. public content/admin content capabilities
30. customer routes
31. admin routes
32. API routes
33. RSC boundaries
34. client components
35. useEffect data fetching
36. API waterfalls
37. polling
38. image/media handling
39. existing tests
40. build/validation scripts

Create:

CURRENT_STATE.md

Include:

- existing feature
- route
- API
- service
- model
- permission
- navigation
- admin control
- current performance characteristics
- reusable?
- duplicate?
- proposed target location
- known gaps
- production risk

DO NOT perform broad refactoring during this phase.

STOP.

===============================================================
PHASE 1 — MIGRATION + DATA INTEGRITY BASELINE
===============================================================

THIS PHASE IS CRITICAL.

The repository previously experienced migration inconsistency.

Before changing ANY migration:

1. Inspect the complete migrations directory.
2. Inspect `_prisma_migrations`.
3. Run:

npx prisma validate --schema packages/db/prisma/schema.prisma

4. Run:

npx prisma migrate status --schema packages/db/prisma/schema.prisma

5. Inspect the actual PostgreSQL schema.
6. Inspect actual indexes using PostgreSQL system catalogs / pg_indexes.
7. Compare:

schema.prisma
VS
migration files
VS
_prisma_migrations
VS
actual PostgreSQL schema

8. Identify any drift.

Create:

MIGRATION_INTEGRITY.md

Document:

- migration history
- migration status
- schema status
- actual DB status
- missing indexes
- unexpected indexes
- missing tables/columns
- migration inconsistencies
- risky migrations
- unresolved drift

NON-NEGOTIABLE:

NEVER use:

prisma db push

prisma migrate reset

DROP DATABASE

DROP TABLE to "fix" development state

deleting migration history

deleting old migrations

rewriting historical migrations

destructive schema synchronization

Do NOT use:

prisma migrate resolve --rolled-back

merely to make Prisma report a clean state.

`migrate resolve` may only be used when the migration state is genuinely understood and the resulting migration history accurately represents reality.

If migration history is inconsistent:

STOP.

Report the inconsistency.

Do not hide it.

For required schema changes:

- create a new additive formal migration
- review SQL before applying
- apply with prisma migrate deploy
- verify actual PostgreSQL schema afterward
- verify indexes using PostgreSQL
- verify Prisma migration status afterward

The migration folder and actual DB must agree.

STOP.

===============================================================
PHASE 2 — PERFORMANCE BASELINE
===============================================================

Create:

PERFORMANCE_BASELINE.md

Measure actual performance.

CUSTOMER:

/dashboard
/dashboard/getting-started
/dashboard/activity
/dashboard/ai-marketing
/dashboard/create
/dashboard/content
/dashboard/calendar
/dashboard/automation
/dashboard/brand
/dashboard/social
/dashboard/analytics
/dashboard/billing
/dashboard/settings

ADMIN:

/dashboard
/users
/content
/jobs
/analytics
/audit
/providers
/routing
/prompts
/templates
/plans
/usage
/credits
/contact-requests
/testimonials
/design
/feature-flags
/system
/security
/admins

PUBLIC:

/
/features
/how-it-works
/solutions
/integrations
/pricing
/faq
/about
/contact
/book-demo

Measure where technically possible:

- TTFB
- server render duration
- DB query count
- DB query latency
- Redis latency
- cache hit/miss
- API p50
- API p95
- API p99
- JS transfer
- JS bundle size
- hydration cost
- client component count
- repeated requests
- duplicate requests
- useEffect waterfalls
- RSC boundaries
- Suspense boundaries
- Prisma includes
- N+1 queries
- expensive aggregations
- full-table scans
- API response size
- polling frequency
- image payloads
- presigned URL generation
- BullMQ wait time
- AI provider latency

Do not invent metrics if instrumentation is unavailable.

If a metric cannot be measured, explicitly state:

"NOT MEASURED — reason."

Create:

PERFORMANCE_ACTION_PLAN.md

Prioritize:

P0 = severe
P1 = high
P2 = medium
P3 = optimization

Each finding must contain:

Problem
Root Cause
File(s)
Query/API/Component
Change Required
Expected Impact
Measured Result
Regression Risk

STOP.

===============================================================
PHASE 3 — PERFORMANCE REMEDIATION
===============================================================

Fix P0 first.

Then P1.

Do NOT mix unrelated UI redesign into this phase.

===============================================================
DATABASE
===============================================================

Audit actual high-volume query patterns.

Potential index dimensions:

workspaceId
brandId
userId
campaignId
contentId
status
createdAt
scheduledAt
publishedAt
automationId
postId

Especially inspect:

Content
Campaign
PlatformVariant
AuditLog
AutomationRun
Notification
AIGenerationRecord
Usage
CreditTransaction
Product
Service
Offer
BrandAsset
SocialAccount

DO NOT blindly add indexes.

Every index must have:

- real query justification
- query pattern
- selectivity reasoning
- migration
- actual DB verification

An index existing in schema.prisma is NOT proof that it exists in PostgreSQL.

Verify actual PostgreSQL indexes.

===============================================================
PRISMA
===============================================================

Avoid:

include: { ...everything }

Prefer:

select: { only required fields }

Eliminate N+1 queries.

Do not repeatedly query the same workspace/session/user inside a request.

Do not fetch complete relational graphs when only a subset is required.

===============================================================
ANALYTICS
===============================================================

Do not scan large raw transactional/event tables on every page load.

Use where appropriate:

- indexed date windows
- aggregates
- precomputed summaries
- caching
- materialized/precomputed data

BUT:

Do not over-engineer analytics before measuring.

For every optimization:

measure before
measure after

===============================================================
CONTENT
===============================================================

Content Library must remain paginated.

Do not default to loading:

250+
500+
1000+

records.

Prefer approximately 25–50 initial records unless existing product behavior requires otherwise.

Use:

- cursor pagination
- bounded pagination
- server filtering
- server sorting
- selective Prisma queries

===============================================================
CALENDAR
===============================================================

Calendar must query only the visible date range.

Month:

current month + required boundary

Week:

current week

List:

bounded date range

NEVER load entire content history into browser memory.

===============================================================
BUSINESS CONTEXT
===============================================================

Existing BusinessContextService remains authoritative.

Do NOT create another business-context system.

Use workspace-scoped caching.

Example:

workspace:{workspaceId}:business-context

NEVER:

business-context

Verify:

- workspace isolation
- TTL
- cache hit/miss
- serialization cost
- Redis connection reuse
- invalidation
- stale-data behavior
- memory growth

Invalidate after changes to:

- business profile
- brand
- brand voice
- brand guidelines
- audience
- product
- service
- offer
- brand asset
- marketing preferences

IMPORTANT:

Do not always load the entire business context.

Support progressive/contextual loading where appropriate.

Base context:

- business
- brand
- voice
- audience

Request-specific context:

- selected product
- selected service
- selected offer
- selected assets
- campaign
- platform

AI context must remain compact.

===============================================================
AI GENERATION
===============================================================

AI generation MUST remain asynchronous.

Correct flow:

Request
↓
Validation
↓
Job creation
↓
Immediate response
↓
BullMQ
↓
Business Context
↓
Routing
↓
Capability validation
↓
Model
↓
Provider
↓
Persist result
↓
UI status

Never hold a long HTTP request open waiting for an AI provider.

Customer-facing code must NOT hardcode provider selection.

Customer requests:

feature/capability/quality

The routing layer resolves:

model/provider.

Preserve:

Feature
↓
Entitlement
↓
QualityTier
↓
RoutingPolicy
↓
CapabilityValidation
↓
AIModel
↓
AIProvider

===============================================================
POLLING
===============================================================

Audit all polling.

Polling must:

- stop at terminal state
- stop after timeout
- back off
- avoid duplicate requests
- stop when appropriate after navigation
- avoid hidden-page waste
- not poll unnecessarily fast

Do not introduce WebSockets unless measurement proves they are required.

===============================================================
RSC / CLIENT ARCHITECTURE
===============================================================

Prefer:

Server Component
+
server-side service
+
parallel independent queries
+
Suspense where useful
+
small DTO
+
small client island

Avoid:

Client Component
→ useEffect
→ fetch API
→ wait
→ fetch second API
→ wait
→ render

BUT:

Do NOT convert components to Server Components merely to satisfy a rule.

If a client component is genuinely interactive, keep it client-side.

Measure:

- server render cost
- DB workload
- payload size
- hydration cost
- interaction cost

===============================================================
SIDEBAR / NAVIGATION PERFORMANCE
===============================================================

Sidebar must NOT preload:

- BusinessContext
- analytics
- billing
- social accounts
- campaigns
- AI providers
- expensive counts

Navigation should primarily contain:

- route metadata
- labels
- icons
- permissions
- entitlement metadata
- feature flags

Destination data loads only when required.

===============================================================
MEDIA
===============================================================

Use:

- thumbnails
- lazy loading
- responsive image sizes
- optimized formats
- object storage
- CDN where configured

Do not load original large images in tables/grids.

===============================================================
PHASE 3 VERIFICATION
===============================================================

After performance fixes:

RE-MEASURE.

Compare against PERFORMANCE_BASELINE.md.

For every claimed improvement provide actual before/after data.

Create:

PERFORMANCE_FIXES.md

Include:

- problem
- root cause
- fix
- baseline
- post-fix
- measured difference
- test method
- regression risk

If improvement is not measured:

mark:

UNMEASURED

Do not claim a percentage.

STOP.

===============================================================
PHASE 4 — SECURITY + TENANT ISOLATION
===============================================================

Before UX redesign, verify:

Authentication
Authorization
RBAC
Workspace isolation
Admin isolation
API authorization
Server actions
Route authorization
Object ownership
Cache isolation
Asset isolation
OAuth isolation
Billing isolation
Credit isolation

Never trust browser-provided:

workspaceId
userId
brandId
role
planId
subscriptionId

Resolve:

authenticated session
↓
membership
↓
workspace
↓
permission
↓
target resource

Verify:

Workspace A cannot access or modify Workspace B.

Verify both:

positive authorization
negative authorization

Test unauthorized access explicitly.

===============================================================
DESIGN & BRANDING — FROZEN
===============================================================

There is an existing working Design & Branding feature.

IT IS FROZEN.

DO NOT:

- rewrite
- refactor
- redesign
- replace
- duplicate
- create another API
- create another database model
- change existing behavior
- change existing styling implementation

First determine its scope:

GLOBAL PLATFORM
WORKSPACE
TENANT
ADMIN ONLY

If workspace-safe:

Expose it through:

Settings
→ Platform
→ Design & Branding

ONLY modify:

- navigation
- permission integration
- breadcrumbs
- mobile access
- command palette integration
- workspace access where already supported

If you discover a defect:

REPORT IT.

Do not opportunistically refactor the feature.

Customer users must never gain access to global platform controls.

===============================================================
PHASE 5 — CUSTOMER NAVIGATION
===============================================================

ONLY after:

- migration integrity verified
- performance verified
- security verified

Refine navigation.

Target information architecture:

HOME
- Overview
- Getting Started
- Recent Activity
- Notifications

AI MARKETING
- AI Studio
- Campaign Generator
- My Campaigns
- AI History
- Templates

BRAND & BUSINESS
- Business Profile
- Brand Brain
- Brand Guidelines
- Brand Assets
- Products
- Services
- Offers
- Audience
- Business Intelligence
- Website/Social Analyzer

CREATE
- Social Post
- Caption & Copy
- Content Ideas
- Carousel
- Advertisement
- Image
- Creative
- Reel/Video
- Campaign
- Offer
- Automation
- Repurpose

CONTENT
- All Content
- Drafts
- Review
- Approved
- Scheduled
- Published
- Failed
- Archived

CALENDAR
- Month
- Week
- List
- Publishing Queue
- Failed Publishing

CAMPAIGNS
- All
- Active
- Scheduled
- Drafts
- Completed
- Templates

AUTOMATION
- My Automations
- Create Automation
- Recipes
- Runs & History
- Failed Runs

SOCIAL ACCOUNTS
- Connected Accounts
- Connect Platform
- Publishing Status
- Permissions

ANALYTICS
- Overview
- Content Performance
- Platform Performance
- Audience
- Campaign Performance
- AI Performance

BILLING
- Current Plan
- Usage & Credits
- Usage Forecast
- Upgrade
- Billing History
- Invoices
- Payment Methods

SETTINGS
- Profile
- Workspace
- Team Members
- Roles & Permissions
- Notifications
- Preferences
- Security
- Connected Apps
- API & Webhooks
- Data & Privacy
- Platform
  - Design & Branding

IMPORTANT:

This is an information architecture target.

DO NOT create a new route merely because it appears above.

First search for existing:

- route
- page
- API
- service
- component
- redirect
- navigation

If functionality already exists:

REUSE IT.

If a route needs renaming:

REDIRECT.

Do not create duplicate systems.

===============================================================
PHASE 6 — CUSTOMER GLOBAL UX
===============================================================

Implement/refine only after performance is protected:

- global search
- command palette
- Create action
- notifications
- workspace switcher
- help
- responsive navigation

Do not preload expensive data.

Customer should experience SocialApp as one complete marketing lifecycle:

Business Profile
↓
Brand Brain
↓
Campaign
↓
Content
↓
Platform Variant
↓
Review
↓
Approval
↓
Calendar
↓
Publish
↓
Analytics

AI should operate this workflow.

AI must not become a disconnected collection of prompt pages.

===============================================================
PHASE 7 — LANDING WEBSITE
===============================================================

ONLY after performance verification.

Preserve the existing visual language and existing working functionality.

Do NOT rebuild as a generic SaaS landing page.

Do NOT create:

- fake statistics
- fake testimonials
- fake AI generations
- fake real-time dashboards
- generic AI buzzwords
- excessive animation
- huge media payloads

Keep the site:

- dynamic
- interactive
- product-led
- truthful
- fast

Existing capabilities should be preserved where implemented:

- feature explorer
- workflow visualization
- AI capability groups
- integrations
- pricing
- FAQ
- testimonials
- contact
- demo
- approval-first workflow
- traceable generation
- honest limitation messaging

===============================================================
PUBLIC INTERACTIVE DEMO
===============================================================

If implemented:

User selects:

- industry
- content goal
- content type
- platform

Display deterministic demo output.

DO NOT call expensive AI providers for anonymous visitors unless specifically designed, protected, rate-limited, and justified.

Clearly label deterministic demo data as:

DEMO
or
PREVIEW

Never imply that a real provider generation occurred when it did not.

===============================================================
LANDING PRICING
===============================================================

Use real plan configuration where available.

Do not hardcode contradictory plan data.

Do not invent:

- discounts
- savings
- limits
- "most popular"
- capabilities

unless configured.

Marketing metadata must NEVER override actual technical entitlements.

===============================================================
LANDING TESTIMONIALS
===============================================================

Never fabricate testimonials.

Only display administrator-approved testimonials.

If none exist:

show legitimate proof such as:

- workflow
- security architecture
- verified capabilities
- verified integrations
- lifecycle traceability

===============================================================
LANDING SEO
===============================================================

Public pages should support:

- title
- description
- canonical
- Open Graph
- social metadata
- sitemap
- robots
- structured data where appropriate

Preserve existing hash navigation.

===============================================================
LANDING ANALYTICS
===============================================================

If first-party analytics already exists or is introduced appropriately, support meaningful events such as:

page_view
feature_view
feature_interaction
pricing_view
compare_plans
signup_click
signin_click
demo_click
contact_submit

Do not introduce invasive tracking unnecessarily.

===============================================================
PHASE 8 — ADMIN CONTROL PLANE
===============================================================

Do not destroy existing admin architecture.

Reuse existing functionality.

Target structure:

OPERATIONS
- Overview
- Users & Workspaces
- Content Oversight
- Background Jobs
- Platform Analytics
- Audit Log

AI PLATFORM
- AI Providers
- AI Models
- Capabilities
- AI Routing
- Quality Tiers
- Routing Policies
- Prompt Management
- Content Templates
- AI Observability
- AI Experiments

COMMERCIAL
- Plans
- Entitlements
- Usage & Cost
- Credits
- Billing
- Cost Protection

GROWTH & WEBSITE
- Website Overview
- Landing Content
- Feature Catalog
- Solutions
- Integrations
- Pricing Presentation
- FAQs
- Testimonials
- Contact Requests
- Demo Requests
- Announcements
- SEO
- Media

PLATFORM
- Design & Branding
- Feature Flags
- System Configuration
- Security
- Administrators

RELIABILITY
- System Health
- Queue Health
- Database Health
- Redis Health
- Provider Health
- Failure Monitoring

Only add controls that are genuinely missing.

Do not duplicate existing admin functionality under new names.

===============================================================
ADMIN CUSTOMER 360
===============================================================

Where supported by existing architecture, customer/workspace management should provide:

- Overview
- Business
- Users
- Roles
- Plan
- Entitlements
- AI Configuration
- AI Usage
- Credits
- Content
- Campaigns
- Calendar
- Social
- Billing
- Activity
- Audit

Support actions must be:

- permission-protected
- audited
- tenant-safe
- reversible where possible

===============================================================
ADMIN RELIABILITY
===============================================================

Monitor where infrastructure exists:

PostgreSQL
Redis
BullMQ
Workers
AI Providers
Object Storage
OAuth

Expose where possible:

- status
- latency
- last check
- last failure
- error reason
- retry state

Do not fabricate health information.

===============================================================
OBSERVABILITY
===============================================================

Introduce or reuse correlation/request IDs.

A significant request/job should be traceable across:

Browser
↓
Next.js
↓
API/service
↓
BullMQ
↓
AI generation
↓
Provider
↓
AIGenerationRecord
↓
CreditTransaction
↓
Relevant audit/usage events

Never expose:

- API keys
- OAuth tokens
- passwords
- secrets
- provider credentials

Logs must be useful without leaking sensitive information.

===============================================================
PHASE 9 — AI PLATFORM ALIGNMENT
===============================================================

Verify:

Feature
Capability
Entitlement
QualityTier
RoutingPolicy
WorkspaceAIOverride
AIModel
AIProvider
PromptTemplate
PromptVersion
AIGenerationRecord

Do not create duplicate routing systems.

Do not hardcode model/provider decisions into customer UI.

Only migrate where necessary.

===============================================================
SOCIAL/OAUTH
===============================================================

Reuse existing OAuth/publishing architecture.

Potential platforms:

Instagram
Facebook
LinkedIn
YouTube
X
TikTok
Pinterest
Google Business

NEVER claim that publishing is production-ready unless real provider credentials and end-to-end provider behavior have been verified.

If credentials are missing:

show truthful configuration/setup state.

===============================================================
ANALYTICS
===============================================================

Support where implemented:

- Overview
- Content Performance
- Platform Performance
- Audience
- Campaign Performance
- AI Performance

Never fabricate analytics.

If integration is unavailable:

show truthful setup/unavailable state.

===============================================================
BILLING / CREDITS
===============================================================

Reuse existing billing.

CreditTransaction remains authoritative.

Do not introduce a second credit ledger.

Do not bypass entitlement checks.

Do not charge credits for failed generations unless existing documented billing semantics explicitly require it.

===============================================================
SECURITY
===============================================================

For every sensitive action:

authenticated session
+
membership
+
role
+
permission
+
workspace scope

Never trust browser:

workspaceId
userId
brandId
role
planId
subscriptionId

Never leak:

OAuth tokens
provider keys
admin credentials
passwords
internal secrets

===============================================================
MOBILE + ACCESSIBILITY
===============================================================

Customer:

- responsive sidebar/drawer
- accessible Create action
- search
- notifications
- mobile calendar
- mobile content list

Landing:

- responsive navigation
- touch-friendly interactions
- no horizontal overflow
- optimized media

Admin:

- desktop-first
- tablet-safe

Accessibility:

- keyboard navigation
- visible focus
- semantic headings
- screen-reader labels
- accessible dialogs
- accessible tabs
- accessible accordions
- accessible command palette
- reduced motion

===============================================================
PERFORMANCE REGRESSION RULE
===============================================================

Every new feature must answer:

"Does this make an existing route slower?"

Measure before and after.

If an interactive feature adds substantial client JavaScript:

reconsider.

Prefer:

server-rendered content
+
small client island.

===============================================================
DATABASE CHANGE SAFETY
===============================================================

Before any schema change:

1. inspect model
2. inspect migrations
3. search usages
4. determine necessity
5. create additive formal migration
6. inspect SQL
7. apply migration
8. verify actual DB
9. run Prisma validation
10. verify migration status

NEVER:

prisma db push
prisma migrate reset
delete migration history
rewrite historical migrations
drop production tables

===============================================================
TESTING
===============================================================

Run when applicable:

npm run lint

npm run typecheck

npm run validate

npm run build

npx vitest run

npx prisma validate --schema packages/db/prisma/schema.prisma

npx prisma migrate status --schema packages/db/prisma/schema.prisma

If available:

npm run test:e2e

npm run test:e2e:admin

npm run test:e2e:all

npm run verify

Report EXACT results.

Do not say "tests pass" without the actual command result.

Do not invent test counts.

===============================================================
FAILURE-PATH ACCEPTANCE
===============================================================

Test production failure cases:

1. AI provider unavailable
2. fallback model unavailable
3. BullMQ job failure
4. Redis unavailable
5. insufficient credits
6. invalid capability/model combination
7. expired OAuth
8. publishing failure
9. asset upload failure
10. database transient failure
11. unauthorized workspace access
12. expired session
13. missing analytics integration
14. provider timeout
15. duplicate job submission

Verify each failure produces:

- truthful state
- recoverable behavior where appropriate
- correct persistence
- no credit corruption
- no cross-workspace leakage
- useful logs
- no secret leakage

===============================================================
CUSTOMER ACCEPTANCE TEST
===============================================================

Verify:

Login
↓
Dashboard
↓
Business Profile
↓
Brand Brain
↓
AI Studio
↓
Create Content
↓
Review
↓
Approve
↓
Calendar
↓
Publish
↓
Analytics

without leaving SocialApp.

Also:

Settings
→ Platform
→ Design & Branding

must be available to authorized customers without changing the frozen Design & Branding implementation.

===============================================================
ADMIN ACCEPTANCE TEST
===============================================================

Admin must be able to operate existing supported functionality for:

- customers
- workspaces
- plans
- entitlements
- AI providers
- AI models
- capabilities
- routing
- quality tiers
- prompts
- AI observability
- credits
- usage/cost
- website content
- FAQ
- testimonials
- contact/demo requests
- SEO
- infrastructure monitoring
- audit logs
- security

without breaking existing admin routes.

===============================================================
LANDING ACCEPTANCE TEST
===============================================================

Landing must:

- load quickly
- remain interactive
- show actual capabilities
- show configured pricing
- show verified integrations
- never fabricate metrics
- never fabricate testimonials
- never fake AI generation
- provide clear CTA
- support mobile
- support keyboard interaction
- preserve current visual identity
- preserve existing hash navigation

It should feel like a real product.

Not:

- static brochure
- animation demo
- fake dashboard

===============================================================
FINAL STATUS DEFINITIONS
===============================================================

Use only:

VERIFIED
PARTIAL
NOT VERIFIED
BLOCKED

VERIFIED means evidence exists.

PARTIAL means some requirements passed but others remain.

NOT VERIFIED means implementation may exist but evidence is insufficient.

BLOCKED means a dependency or integrity issue prevents safe continuation.

Never use "VERIFIED" because code merely exists.

===============================================================
MANDATORY REPORTS
===============================================================

Create/update:

CURRENT_STATE.md
MIGRATION_INTEGRITY.md
PERFORMANCE_BASELINE.md
PERFORMANCE_ACTION_PLAN.md
PERFORMANCE_FIXES.md
LANDING_AUDIT.md
ADMIN_GAP_ANALYSIS.md

At the end of each phase, report:

1. What was inspected
2. What changed
3. Files changed
4. Database changes
5. Migration changes
6. Performance measurements
7. Security findings
8. Tests executed
9. Exact results
10. Remaining issues
11. Status:
   VERIFIED / PARTIAL / NOT VERIFIED / BLOCKED

===============================================================
FINAL REPORT
===============================================================

Return:

1. Architecture discovered
2. Migration integrity
3. Database changes
4. Actual indexes
5. Performance baseline
6. Performance bottlenecks
7. Performance fixes
8. Before/after measurements
9. Cache verification
10. BusinessContext verification
11. RSC changes
12. API/query changes
13. Customer navigation changes
14. Design & Branding integration
15. RBAC changes
16. Entitlement changes
17. Landing improvements
18. Admin improvements
19. AI architecture changes
20. Security verification
21. Workspace isolation verification
22. OAuth status
23. Publishing status
24. Test results
25. Build result
26. Production configuration required
27. Remaining gaps
28. Production blockers

===============================================================
MANDATORY STOP GATES
===============================================================

STOP after Phase 0.

STOP after Phase 1.

STOP after Phase 2.

STOP after Phase 3.

STOP after Phase 4.

STOP after Phase 5.

STOP after Phase 6.

STOP after Phase 7.

STOP after Phase 8.

STOP after Phase 9.

Do NOT automatically continue into the next phase.

===============================================================
START NOW
===============================================================

FIRST ACTION:

AUDIT ONLY.

Do NOT redesign the UI.

Do NOT redesign the landing page.

Do NOT restructure navigation.

Do NOT modify Design & Branding.

Do NOT create duplicate systems.

Do NOT modify historical migrations.

Do NOT use destructive database operations.

Inspect:

1. repository
2. customer routes
3. admin routes
4. landing implementation
5. landing reference/PDF if available
6. Prisma schema
7. migrations
8. actual PostgreSQL indexes
9. Redis
10. BusinessContextService
11. RSC boundaries
12. useEffect fetches
13. API waterfalls
14. content pagination
15. analytics queries
16. calendar queries
17. BullMQ
18. AI generation
19. RBAC
20. entitlement system
21. Design & Branding
22. existing admin Platform
23. existing public-content/admin-content capabilities

Create:

CURRENT_STATE.md

Then STOP.

Do not proceed to implementation until the audit result is reported.
SOCIALAPP — FINAL MASTER IMPLEMENTATION PROMPT
===============================================================
ROLE: PRINCIPAL ARCHITECT + PERFORMANCE ENGINEER + SAAS PRODUCT
ARCHITECT + NEXT.JS ENGINEER + SECURITY ENGINEER + UX ENGINEER
+ AI PLATFORM ARCHITECT + ADMIN CONTROL-PLANE ARCHITECT
===============================================================

You are working on an existing mature production-style SaaS platform:

SOCIALAPP AI MARKETING PLATFORM

THIS IS NOT A GREENFIELD PROJECT.

Your job is to improve, complete, optimize, and harden the existing platform without unnecessarily rebuilding or replacing working functionality.

===============================================================
0. SOURCE OF TRUTH
===============================================================

Use these materials as the implementation baseline:

1. Current repository README / implementation state.
2. Existing Phase 2 architecture.
3. Existing landing website implementation and current landing snapshot/PDF.
4. Existing customer portal.
5. Existing admin portal.
6. Existing Design & Branding implementation.

The current platform already uses:
- Next.js monorepo
- apps/web
- apps/admin
- PostgreSQL
- Prisma
- Redis
- BullMQ
- React Server Components
- database indexes
- Redis BusinessContext caching
- customer authentication
- separate admin authentication
- AI generation
- campaigns/content/calendar/automation
- social integrations
- billing
- admin control plane

The current Phase 2 architecture separates:
- Admin Control Plane
- Customer UX
- Business Context Pipeline
- AI Routing Engine

and defines:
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
Campaign
ContentItem
PlatformVariant
Usage
CreditTransaction
CostProtectionRule

Reuse existing implementations wherever they already exist. :contentReference[oaicite:0]{index=0} :contentReference[oaicite:1]{index=1}

The current README identifies the customer portal, admin portal, Phase 2 RSC/index/Redis improvements, validation commands, and current route structure. :contentReference[oaicite:2]{index=2}

The current landing website already contains:
- interactive feature exploration
- workflow visualization
- four AI capability groups
- platform/integration presentation
- pricing
- FAQ
- testimonials
- contact/demo flows
- approval-first workflow
- traceable generation messaging
- honest limitation messaging

Do not turn this into a generic static marketing website. :contentReference[oaicite:3]{index=3} :contentReference[oaicite:4]{index=4}

===============================================================
1. #1 PRIORITY — APPLICATION SLOWNESS
===============================================================

PERFORMANCE IS THE FIRST PRIORITY.

Before redesigning navigation.
Before adding new features.
Before adding animations.
Before adding landing-page functionality.
Before adding unnecessary database models.

FIRST:

MEASURE.

THEN:

IDENTIFY.

THEN:

FIX.

THEN:

MEASURE AGAIN.

Do not treat skeleton loaders as a performance fix.

Do not make the application "look faster" while the underlying architecture remains slow.

===============================================================
2. PERFORMANCE-FIRST EXECUTION ORDER
===============================================================

MANDATORY ORDER:

PHASE 0
Repository + Architecture Audit

PHASE 1
Full Performance Audit

PHASE 2
Fix Highest-Impact Performance Problems

PHASE 3
Re-measure and verify improvement

PHASE 4
Only then implement navigation / UX improvements

PHASE 5
Only then improve landing website

PHASE 6
Only then add missing admin capabilities

PHASE 7
Final security + QA + regression verification

Do NOT skip directly to UI work.

===============================================================
3. PERFORMANCE AUDIT — CUSTOMER PORTAL
===============================================================

Measure actual performance for:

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

Audit:

- TTFB
- server render duration
- DB query count
- DB query latency
- Redis latency
- cache hit/miss
- API p50
- API p95
- API p99
- JS bundle size
- hydration cost
- client component count
- repeated requests
- duplicate requests
- useEffect waterfalls
- unnecessary client fetching
- RSC boundaries
- Suspense boundaries
- large Prisma includes
- N+1 queries
- expensive aggregations
- full-table scans
- large API responses
- unnecessary polling
- image/media payloads
- signing/presigned URL latency
- BullMQ wait time where applicable
- AI provider latency where applicable

===============================================================
4. PERFORMANCE AUDIT — ADMIN
===============================================================

Measure:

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

Look specifically for:

- synchronous dashboard aggregation
- expensive admin counts
- full audit-table scans
- full jobs-table scans
- provider health checks blocking page render
- large workspace/user queries
- unnecessary server/client duplication
- excessive polling
- duplicate data requests

Admin dashboards must remain operationally fast even with large datasets.

===============================================================
5. PERFORMANCE AUDIT — PUBLIC LANDING WEBSITE
===============================================================

Measure:

/
#overview
#features
#how-it-works
#pricing
#faq
#contact

Also measure any real routes such as:

/features
/how-it-works
/solutions
/integrations
/pricing
/faq
/about
/contact
/book-demo

Track:

- TTFB
- LCP
- INP
- CLS
- JS transfer
- hydration
- image weight
- font weight
- client component count
- API requests before first render
- API requests after interaction
- unused JS
- repeated fetches

The public site must remain fast even after adding interactive functionality.

===============================================================
6. PERFORMANCE REPORT
===============================================================

Create:

PERFORMANCE_BASELINE.md

Include real measured numbers.

Then create:

PERFORMANCE_ACTION_PLAN.md

Prioritize findings:

P0 — severe
P1 — high
P2 — medium
P3 — optimization

Every performance fix must identify:

Problem
Root Cause
File(s)
Query/API/Component
Change
Expected impact
Measured result
Regression risk

DO NOT claim improvement without measurement.

===============================================================
7. PERFORMANCE RULE — SERVER FIRST
===============================================================

Prefer:

React Server Components
+
Server-side services
+
Parallel DB queries
+
Suspense
+
Streaming
+
Small DTOs
+
Pagination
+
Indexed queries
+
Workspace-scoped Redis cache
+
Lazy client islands

Avoid:

useEffect
→ fetch API
→ wait
→ fetch second API
→ wait
→ render

Replace client waterfalls with server-side composition wherever appropriate.

Use Promise.all only for genuinely independent operations.

Do not create uncontrolled DB concurrency.

===============================================================
8. PERFORMANCE RULE — DO NOT FETCH EVERYTHING
===============================================================

Never load:

- entire content library
- entire campaign history
- entire audit history
- all jobs
- all analytics records
- all notifications
- all users
- all assets

by default.

Use:

- cursor pagination
- limit/offset where appropriate
- date-window queries
- selective Prisma `select`
- indexed filters
- aggregate queries
- server-side filtering
- server-side sorting

===============================================================
9. PERFORMANCE RULE — SIDEBAR
===============================================================

The sidebar must NOT trigger:

- database queries
- BusinessContext loading
- analytics loading
- billing loading
- social loading
- campaign loading
- AI provider loading

Opening the sidebar/submenu must be cheap.

Navigation should primarily contain:

route metadata
icons
labels
permission metadata
entitlement metadata

Actual data loads only when the destination page is opened.

===============================================================
10. PERFORMANCE RULE — DATABASE
===============================================================

Audit all high-volume queries.

Inspect indexes for:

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

especially on:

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

Do NOT blindly add indexes.

For every index:
- identify a real query
- verify query pattern
- verify selectivity
- verify migration
- verify actual DB index

===============================================================
11. PERFORMANCE RULE — PRISMA
===============================================================

Avoid broad:

include: { ...everything }

Prefer:

select: { ...only-required-fields }

Eliminate N+1 patterns.

Do not query the same workspace repeatedly inside the same request.

Do not create repeated session/workspace queries unnecessarily.

===============================================================
12. PERFORMANCE RULE — REDIS
===============================================================

Existing BusinessContext caching MUST be reviewed.

Use workspace-scoped cache keys:

workspace:{workspaceId}:business-context

Never:

business-context

Verify:

- cache invalidation
- TTL
- serialization cost
- hit ratio
- cross-workspace isolation
- stale data behavior
- Redis connection reuse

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

Do not create unbounded cache growth.

===============================================================
13. PERFORMANCE RULE — BUSINESS CONTEXT
===============================================================

BusinessContextService should progressively load only relevant context.

Do not always load:

all products
all services
all offers
all assets
all audience data
all documents

for every request.

Use:

base context
+
request-specific context

Example:

base:
business
brand
voice
audience

request-specific:
selected product
selected service
selected offer
selected assets
campaign context
platform context

Keep AI context compact.

===============================================================
14. PERFORMANCE RULE — ANALYTICS
===============================================================

Do not scan raw event tables on every page load.

Use:

- indexed aggregates
- precomputed summaries
- date-window queries
- caching where safe
- materialized/precomputed data where justified

Do not over-engineer before measuring.

===============================================================
15. PERFORMANCE RULE — CONTENT
===============================================================

Content Library must remain paginated.

Never default to:

250+
500+
1000+

records.

Use:

25–50 reasonable initial records

unless current product behavior requires otherwise.

Load more through pagination/cursor navigation.

===============================================================
16. PERFORMANCE RULE — CALENDAR
===============================================================

Calendar must query ONLY the visible date range.

Month:
current month + small boundary if required

Week:
current week

List:
bounded date range

Never load entire content history into the browser.

===============================================================
17. PERFORMANCE RULE — AI GENERATION
===============================================================

AI generation must remain asynchronous.

Correct:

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
Provider
↓
Persist result
↓
UI status

Never hold long HTTP requests open waiting for providers.

===============================================================
18. PERFORMANCE RULE — POLLING
===============================================================

Audit every polling mechanism.

Polling must:

- stop after terminal state
- avoid duplicate requests
- back off
- avoid hidden-page waste where practical
- stop after timeout
- not continue after navigation

Do not introduce WebSockets unless there is a measured requirement.

===============================================================
19. PERFORMANCE RULE — MEDIA
===============================================================

Use:

- thumbnails for lists
- lazy loading
- responsive sizes
- optimized formats
- object storage
- CDN where configured

Do not load original large images into tables/grids.

===============================================================
20. ONLY AFTER PERFORMANCE FIXES — CUSTOMER NAVIGATION
===============================================================

After performance is measured and major bottlenecks are addressed, refine customer navigation.

Target architecture:

HOME
├─ Overview
├─ Getting Started
├─ Recent Activity
└─ Notifications

AI MARKETING
├─ AI Studio
├─ Campaign Generator
├─ My Campaigns
├─ AI History
└─ Templates

BRAND & BUSINESS
├─ Business Profile
├─ Brand Brain
├─ Brand Guidelines
├─ Brand Assets
├─ Products
├─ Services
├─ Offers & Promotions
├─ Audience
├─ Business Intelligence
└─ Website / Social Analyzer

CREATE
├─ Social Post
├─ Caption & Copy
├─ Content Ideas
├─ Carousel
├─ Advertisement
├─ Image
├─ Creative
├─ Reel / Video
├─ Campaign
├─ Offer
├─ Automation
└─ Repurpose

CONTENT
├─ All Content
├─ Drafts
├─ Review
├─ Approved
├─ Scheduled
├─ Published
├─ Failed
└─ Archived

CALENDAR
├─ Month
├─ Week
├─ List
├─ Publishing Queue
└─ Failed Publishing

CAMPAIGNS
├─ All
├─ Active
├─ Scheduled
├─ Drafts
├─ Completed
└─ Templates

AUTOMATION
├─ My Automations
├─ Create Automation
├─ Recipes
├─ Runs & History
└─ Failed Runs

SOCIAL ACCOUNTS
├─ Connected Accounts
├─ Connect Platform
├─ Publishing Status
└─ Permissions

ANALYTICS
├─ Overview
├─ Content Performance
├─ Platform Performance
├─ Audience
├─ Campaign Performance
└─ AI Performance

BILLING
├─ Current Plan
├─ Usage & Credits
├─ Usage Forecast
├─ Upgrade
├─ Billing History
├─ Invoices
└─ Payment Methods

SETTINGS
├─ Profile
├─ Workspace
├─ Team Members
├─ Roles & Permissions
├─ Notifications
├─ Preferences
├─ Security
├─ Connected Apps
├─ API & Webhooks
├─ Data & Privacy
└─ Platform
   └─ Design & Branding

Do NOT create duplicate routes if equivalent routes already exist.

Existing implementation wins.

Use redirects/aliases when renaming existing URLs.

===============================================================
21. CRITICAL — CUSTOMER DESIGN & BRANDING
===============================================================

There is already a working:

⚙️ Platform
└─ Design & Branding

feature.

It is working perfectly.

THIS FEATURE IS FROZEN.

DO NOT:

- modify it
- refactor it
- rewrite it
- redesign its internals
- replace components
- create a new API
- create a new database model
- create duplicate settings
- change its working behavior
- change its current styling implementation

ONLY integrate customer access if the existing implementation is workspace-safe.

Customer should be able to access:

Settings
→ Platform
→ Design & Branding

and edit their design at any time.

===============================================================
22. DESIGN & BRANDING — FIRST INSPECT SCOPE
===============================================================

Before exposing the feature:

Determine exactly what existing Design & Branding controls.

Possible scopes:

GLOBAL PLATFORM
WORKSPACE
TENANT
ADMIN ONLY

If the current implementation is workspace/tenant scoped:

integrate it into customer navigation.

If it is global platform-only:

DO NOT expose global platform controls to customers.

Instead:

- identify existing workspace-level branding support
- reuse it if it already exists
- report a gap if no safe workspace-scoped implementation exists
- do not rewrite the working global implementation merely to satisfy navigation

===============================================================
23. DESIGN & BRANDING CUSTOMER RBAC
===============================================================

Reuse existing RBAC.

Possible logical permissions:

design_branding.view
design_branding.manage

Map to current roles.

Expected behavior:

OWNER
full control

ADMIN
full control where existing permission model allows

MANAGER
according to existing RBAC

EDITOR
read-only or denied according to existing RBAC

VIEWER
read-only or denied

Do not invent a second permission framework.

Server-side authorization is mandatory.

===============================================================
24. DESIGN & BRANDING SECURITY
===============================================================

Customer can modify ONLY their own workspace scope.

Never trust:

workspaceId
brandId
userId
role

from the browser.

Resolve:

authenticated session
→ membership
→ workspace
→ permission
→ target resource

Verify:

Workspace A cannot alter Workspace B.

Existing admin Design & Branding behavior must remain intact.

===============================================================
25. CUSTOMER PRODUCT MODEL
===============================================================

Customer workflow:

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

AI should NOT be a disconnected set of prompt pages.

===============================================================
26. BRAND & BUSINESS
===============================================================

Provide access to:

Business Profile
Brand Brain
Brand Guidelines
Brand Assets
Products
Services
Offers
Audience
Business Intelligence
Website/Social Analyzer

Reuse BusinessContextService.

Do not create another brand/business context system.

===============================================================
27. AI STUDIO
===============================================================

Central AI workspace.

Support where existing implementations exist:

- social posts
- captions
- content ideas
- advertisements
- images
- creatives
- carousels
- reels
- video concepts
- scripts
- translation
- rewriting
- variants
- repurposing
- campaign generation

AI must use:

brand
audience
product
service
offer
campaign
platform

context.

===============================================================
28. CAMPAIGNS
===============================================================

Architecture:

Campaign
↓
ContentItem
↓
PlatformVariant

Campaign detail:

Overview
Objective
Audience
Products
Services
Offers
Content
Platform Variants
Calendar
Automation
Performance
AI Activity
Settings

Reuse existing models/services.

===============================================================
29. CONTENT
===============================================================

States:

Draft
Review
Approved
Scheduled
Published
Failed
Archived

Actions:

Create
Edit
Duplicate
Regenerate
Repurpose
Approve
Reject
Schedule
Publish
Archive
Restore

All state transitions must be server-validated.

===============================================================
30. AUTOMATION
===============================================================

Reuse BullMQ.

Support:

- recurring content
- campaign generation
- offer promotion
- product promotion
- social repurposing
- approval flows
- notifications
- scheduled generation
- content recycling

States:

Queued
Running
Completed
Failed
Paused
Cancelled

===============================================================
31. SOCIAL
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

Never claim publishing works unless technically verified.

===============================================================
32. ANALYTICS
===============================================================

Support:

Overview
Content Performance
Platform Performance
Audience
Campaign Performance
AI Performance

Do not fabricate data.

If an integration is not connected:

show a truthful setup state.

===============================================================
33. BILLING
===============================================================

Current Plan
Usage & Credits
Usage Forecast
Upgrade
Billing History
Invoices
Payment Methods

Use existing billing and credit systems.

CreditTransaction remains authoritative.

===============================================================
34. PLAN / ENTITLEMENT
===============================================================

Use existing entitlement architecture.

Do NOT scatter:

if Starter
if Pro
if Premium

throughout the UI.

Use feature/entitlement keys.

Navigation should be:

role-aware
+
entitlement-aware
+
feature-flag-aware

Backend remains authoritative.

===============================================================
35. AI ROUTING
===============================================================

Architecture:

Feature
↓
Entitlement
↓
Quality Tier
↓
Routing Policy
↓
Capability Validation
↓
Model
↓
Provider

Support:

- primary model
- fallback model
- capabilities
- retries
- timeout
- cost protection

Do not hardcode provider/model choices into customer pages.

===============================================================
36. PUBLIC LANDING WEBSITE — IMPORTANT
===============================================================

The current landing website is already much more interactive than a normal static brochure.

KEEP THAT DIRECTION.

The current site includes an interactive feature explorer, feature-specific detail views, AI capability grouping, workflow explanation, platform sections, pricing, FAQ, social proof, contact/demo areas, and a five-step "brief to calendar" workflow. :contentReference[oaicite:5]{index=5} :contentReference[oaicite:6]{index=6}

Do NOT rebuild the landing page as:

- generic SaaS template
- huge gradient hero
- static feature grid
- fake real-time dashboard
- fake customer statistics
- fake testimonials
- generic AI buzzwords
- excessive animations

The goal:

DYNAMIC PRODUCT-LED WEBSITE

not:

STATIC MARKETING BROCHURE

===============================================================
37. LANDING PAGE — DYNAMIC MEANS
===============================================================

Make it dynamic through:

- interactive feature explorer
- product workflow visualization
- platform filters
- capability explorer
- pricing comparison
- solution/use-case explorer
- interactive demo preview
- progressive disclosure
- dynamic FAQs
- real admin-managed testimonials
- real plan data
- real integration metadata
- auth-aware CTA
- subtle animations
- product UI previews
- contextual CTAs

NOT through fabricated data.

===============================================================
38. LANDING HERO
===============================================================

The hero should communicate:

WHAT SOCIALAPP DOES

WHY IT IS DIFFERENT

HOW IT WORKS

Primary CTA:
Create account

Secondary:
Explore the product

Optional:
Book demo

Make the hero visually interactive.

Preferred visual:

Business
→ Brief
→ Brand context
→ AI generation
→ Review
→ Schedule
→ Publish

Use deterministic demo data for public preview.

Clearly label demo content as demo/preview.

Never claim a public anonymous action performed a real provider generation unless it actually did.

===============================================================
39. INTERACTIVE PUBLIC PRODUCT DEMO
===============================================================

Create a lightweight, non-expensive public preview.

User chooses:

Industry
Content goal
Content type
Platform

Then display a product-style preview:

Brand-aware context
→ Generation
→ Review
→ Calendar

Use deterministic data.

DO NOT call expensive AI providers for anonymous visitors unless specifically designed and protected.

Never fake a successful real generation.

===============================================================
40. FEATURE EXPLORER
===============================================================

Keep and improve the existing feature explorer.

Categories:

Copy & Content
Visual Content
Video
Structured Content

Interaction:

click
hover
keyboard
mobile selection

Show:

- description
- use case
- presets
- supported output
- platform relationship
- visual preview
- CTA

Where possible use structured feature metadata from the application rather than duplicating feature definitions.

===============================================================
41. PUBLIC PRODUCT CAPABILITY CATALOG
===============================================================

Public site may expose:

Copy & Content
Visual Content
Video
Structured Content

Examples:
- professional captions
- promotional copy
- educational copy
- product/service copy
- festival content
- local event content
- polls
- story ideas
- image generation
- promotional posters
- branded graphics
- ad creatives
- image variations
- reel concepts
- reel scripts
- hooks
- scenes
- voiceovers
- subtitles
- carousels
- multi-slide copy
- ad packages
- campaign content

Only advertise features actually implemented.

===============================================================
42. WORKFLOW VISUALIZATION
===============================================================

Keep the approval-first model.

Show:

Draft
↓
Review
↓
Approved
↓
Scheduled
↓
Published

Clicking a state reveals:

- what it means
- what happens next
- who can act
- why the state exists

This must reflect actual backend state transitions.

===============================================================
43. PUBLIC INTEGRATIONS
===============================================================

Show actual public integration state.

For each platform:

Generation
Publishing
Connection requirement
Availability

Potential:

Instagram
Facebook
LinkedIn
X
TikTok
Pinterest
Google Business
YouTube

Do not claim unsupported publishing.

===============================================================
44. DYNAMIC PRICING
===============================================================

Pricing should use the real plan configuration.

Do not duplicate hardcoded plan data in the landing UI if the application already has plan configuration.

Support:

Plan cards
Compare all
Monthly/yearly if actually supported
Credits
Usage limits
Brands
Seats
Automation
Advanced AI

Do not invent:

discounts
"most chosen"
savings
limits

unless configured.

===============================================================
45. PUBLIC FAQ
===============================================================

Keep FAQ dynamic.

Categories:

Product
AI
Publishing
Security
Billing
Credits
Integrations
Teams

Support:
- search
- accordion
- category filter
- keyboard accessibility

===============================================================
46. PUBLIC TESTIMONIALS
===============================================================

Never fabricate testimonials.

Only display administrator-approved testimonials.

If there are none:

show an alternative proof section.

Possible legitimate proof:

- product workflow
- security architecture
- supported capabilities
- verified integrations
- traceable lifecycle

===============================================================
47. CONTACT + DEMO
===============================================================

Keep:

Contact
Book Demo

Persist real requests through backend.

Support:

- validation
- rate limiting
- spam protection
- secure storage
- admin workflow
- status tracking
- attribution metadata where appropriate

===============================================================
48. ADMIN CONTROL PLANE
===============================================================

Do not destroy the existing admin architecture.

Target structure:

OPERATIONS
├─ Overview
├─ Users & Workspaces
├─ Content Oversight
├─ Background Jobs
├─ Platform Analytics
└─ Audit Log

AI PLATFORM
├─ AI Providers
├─ AI Models
├─ Capabilities
├─ AI Routing
├─ Quality Tiers
├─ Routing Policies
├─ Prompt Management
├─ Content Templates
├─ AI Observability
└─ AI Experiments

COMMERCIAL
├─ Plans
├─ Entitlements
├─ Usage & Cost
├─ Credits
├─ Billing
└─ Cost Protection

GROWTH & WEBSITE
├─ Website Overview
├─ Landing Content
├─ Feature Catalog
├─ Solutions
├─ Integrations
├─ Pricing Presentation
├─ FAQs
├─ Testimonials
├─ Contact Requests
├─ Demo Requests
├─ Announcements
├─ SEO
└─ Media

PLATFORM
├─ Design & Branding
├─ Feature Flags
├─ System Configuration
├─ Security
└─ Administrators

RELIABILITY
├─ System Health
├─ Queue Health
├─ Database Health
├─ Redis Health
├─ Provider Health
└─ Failure Monitoring

Do not duplicate functionality that already exists under another menu.

===============================================================
49. ADMIN DESIGN & BRANDING
===============================================================

Existing admin Design & Branding is working.

DO NOT change its internal implementation unless required by an actual defect.

Customer access is separate.

Do not allow customer users into global platform configuration.

===============================================================
50. ADMIN GROWTH / WEBSITE CONTROL
===============================================================

The admin should be able to manage public website content where useful:

- hero metadata
- feature marketing metadata
- solutions
- integrations
- FAQ
- testimonials
- announcements
- contact requests
- demo requests
- SEO
- public media
- pricing presentation metadata

Do not allow marketing metadata to override actual technical entitlement.

===============================================================
51. ADMIN FEATURE CATALOG
===============================================================

Public presentation metadata:

title
description
category
public visibility
display order
use cases
preview
CTA

Runtime AI configuration remains separate.

Do not mix marketing content with provider routing.

===============================================================
52. ADMIN PRICING PRESENTATION
===============================================================

Plans and entitlements remain authoritative.

Admin may control:

- display order
- public name
- description
- badge
- recommended label
- visibility

but cannot make the public site claim capabilities that the actual entitlement system does not grant.

===============================================================
53. ADMIN CONTENT WORKFLOW
===============================================================

For website-managed content:

Draft
→ Preview
→ Publish

Where appropriate:

Schedule
Unpublish
Archive

Audit:
who
what
when

===============================================================
54. ADMIN CUSTOMER 360
===============================================================

Users & Workspaces should support:

Overview
Business
Users
Roles
Plan
Entitlements
AI Configuration
AI Usage
Credits
Content
Campaigns
Calendar
Social
Billing
Activity
Audit

Support actions must be:

- permission-protected
- audited
- tenant-safe
- reversible where possible

===============================================================
55. ADMIN RELIABILITY
===============================================================

Monitor:

PostgreSQL
Redis
BullMQ
Workers
AI Providers
Object Storage
OAuth integrations

Expose:

status
latency
last check
last failure
error reason
retry state

===============================================================
56. SECURITY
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

Do not leak:

OAuth tokens
provider keys
admin credentials
passwords
internal secrets

===============================================================
57. CACHE SAFETY
===============================================================

All workspace-sensitive cache keys must contain workspace identity.

Never cache user-sensitive or tenant-sensitive data globally.

Public landing cache is separate from customer cache.

===============================================================
58. DATABASE SAFETY
===============================================================

Before schema changes:

1. inspect existing model
2. inspect existing migration
3. search usages
4. determine whether change is necessary
5. create additive formal migration
6. test migration
7. validate

NEVER:

prisma db push
prisma migrate reset
delete migration history
drop production tables

===============================================================
59. ROUTE SAFETY
===============================================================

Before creating a route:

Search:

existing route
existing page
existing API
existing service
existing component
existing redirect
existing navigation

If it exists:

REUSE IT.

If renamed:

REDIRECT.

Do not create duplicates.

===============================================================
60. MOBILE
===============================================================

Customer portal:

- responsive sidebar/drawer
- accessible Create
- search
- notifications
- mobile calendar
- mobile content list

Landing:

- responsive navigation
- interactive sections usable on touch
- no horizontal overflow
- no huge media payloads

Admin:
desktop-first but tablet-safe.

===============================================================
61. ACCESSIBILITY
===============================================================

Support:

- keyboard navigation
- visible focus
- screen reader labels
- semantic headings
- accessible dialogs
- accessible tabs
- accessible accordions
- accessible command palette
- reduced motion

===============================================================
62. AUTH-AWARE LANDING
===============================================================

Anonymous:

Create account
Sign in

Authenticated customer:

Open dashboard

Authenticated admin:

Open admin

Do not unnecessarily send authenticated users through signup.

===============================================================
63. SEO
===============================================================

Public pages need:

- title
- description
- canonical
- Open Graph
- social metadata
- sitemap
- robots
- structured data where appropriate

Keep current hash links working for compatibility.

===============================================================
64. PUBLIC ANALYTICS
===============================================================

Track meaningful first-party events where appropriate:

page_view
feature_view
feature_interaction
pricing_view
compare_plans
signup_click
signin_click
demo_click
contact_submit

Do not add invasive tracking unnecessarily.

===============================================================
65. PERFORMANCE REGRESSION RULE
===============================================================

Every new feature must answer:

Does this make an existing route slower?

Measure before and after.

If a new interactive feature adds significant client JavaScript:

reconsider.

Prefer server-rendered content + small client island.

===============================================================
66. FINAL IMPLEMENTATION PHASES
===============================================================

PHASE 0
AUDIT ONLY

Inspect entire repository.

Create:

CURRENT_STATE.md

Include:

Current feature
Route
API
Service
Model
Permission
Navigation
Admin control
Performance characteristics
Reusable?
Target location

DO NOT make large changes yet.

===============================================================

PHASE 1
PERFORMANCE BASELINE

Create:

PERFORMANCE_BASELINE.md

Measure:

Customer
Admin
Landing

Rank:

P0
P1
P2
P3

STOP.

===============================================================

PHASE 2
PERFORMANCE FIXES

Fix P0 first.

Then P1.

Do not mix unrelated UX changes into performance commits unless necessary.

Create:

PERFORMANCE_FIXES.md

Include before/after measurements.

STOP.

===============================================================

PHASE 3
DESIGN & BRANDING CUSTOMER ACCESS

Verify scope.

If workspace-safe:

Expose:

Settings
→ Platform
→ Design & Branding

ONLY change:
- navigation
- permission integration
- workspace scope if already supported
- breadcrumbs
- mobile access
- command palette

DO NOT alter working implementation.

STOP.

===============================================================

PHASE 4
CUSTOMER NAVIGATION

Refine information architecture.

Preserve routes.

Do not create duplicate pages.

STOP.

===============================================================

PHASE 5
CUSTOMER GLOBAL UX

Implement/refine:

- search
- command palette
- Create
- notifications
- workspace switcher
- help

Do not preload expensive data.

STOP.

===============================================================

PHASE 6
LANDING WEBSITE

Preserve current visual language.

Improve interactivity:

- hero
- feature explorer
- capability explorer
- workflow
- integrations
- pricing
- solutions
- product preview
- FAQ
- social proof
- contact
- demo

Keep it dynamic, product-led, truthful, and fast.

STOP.

===============================================================

PHASE 7
ADMIN GROWTH / WEBSITE

Add only genuinely missing admin controls.

Prioritize:

FAQ
Testimonials
Landing Content
Feature Catalog
Contact Requests
Demo Requests
SEO
Announcements
Integrations
Pricing Presentation

STOP.

===============================================================

PHASE 8
AI PLATFORM ALIGNMENT

Verify:

Feature
Capability
Entitlement
QualityTier
RoutingPolicy
WorkspaceAIOverride
AIModel
AIProvider
PromptVersion
AIGenerationRecord

Only migrate where necessary.

STOP.

===============================================================

PHASE 9
SECURITY + QA

Run:

npm run lint
npm run typecheck
npm run validate
npm run build
npx vitest run
npx prisma validate
npx prisma migrate status --schema packages/db/prisma/schema.prisma

If available:

npm run test:e2e
npm run test:e2e:admin
npm run test:e2e:all
npm run verify

STOP.

===============================================================
67. REQUIRED PERFORMANCE ACCEPTANCE TEST
===============================================================

Do not declare performance work complete until:

1. No obvious useEffect fetch waterfalls remain on major pages.
2. Major data-heavy routes use server-side fetching appropriately.
3. Content is paginated.
4. Calendar uses date-window queries.
5. Analytics does not perform full raw-table scans per page.
6. BusinessContext cache is workspace-scoped.
7. Cache invalidation works.
8. Sidebar expansion does not trigger expensive data fetches.
9. Large Prisma includes are eliminated where unnecessary.
10. High-volume queries have appropriate indexes.
11. AI generation is asynchronous.
12. Landing page remains lightweight.
13. New navigation does not preload every section.
14. API requests are measured before and after major changes.

===============================================================
68. REQUIRED CUSTOMER ACCEPTANCE TEST
===============================================================

Customer must be able to:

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

must be available to authorized customers without modifying the working Design & Branding implementation.

===============================================================
69. REQUIRED ADMIN ACCEPTANCE TEST
===============================================================

Admin must be able to:

manage customers
manage plans
manage entitlements
manage AI providers
manage models
manage capabilities
manage routing
manage quality tiers
manage prompts
monitor AI
manage credits
manage usage/cost
manage website content
manage FAQ
manage testimonials
manage contact/demo requests
manage SEO
monitor infrastructure
view audit logs
manage security

without breaking existing admin routes.

===============================================================
70. REQUIRED LANDING WEBSITE ACCEPTANCE TEST
===============================================================

Landing website must:

- load quickly
- feel interactive
- show real capabilities
- show actual configured pricing
- show verified integrations
- not fabricate metrics
- not fabricate testimonials
- not fake AI generations
- provide clear CTA
- support mobile
- support keyboard interaction
- preserve current visual identity
- maintain existing hash navigation

It must feel like:

A REAL PRODUCT

not:

A STATIC BROCHURE

and not:

A MARKETING ANIMATION DEMO.

===============================================================
71. REQUIRED FINAL REPORT
===============================================================

Return:

1. Current architecture discovered
2. Performance baseline
3. Performance bottlenecks found
4. Performance fixes implemented
5. Before/after measurements
6. Customer navigation changes
7. Design & Branding integration
8. Customer RBAC changes
9. Entitlement changes
10. Landing website improvements
11. Admin improvements
12. AI architecture changes
13. Database changes
14. Migrations
15. Routes added
16. Routes preserved
17. Redirects
18. Security verification
19. Cache verification
20. Workspace isolation verification
21. Test results
22. Build result
23. Production configuration required
24. Remaining gaps
25. Production blockers

Use:

VERIFIED
PARTIAL
NOT VERIFIED
BLOCKED

Never claim success without evidence.

===============================================================
72. MOST IMPORTANT FINAL PRINCIPLES
===============================================================

PRINCIPLE 1:
PERFORMANCE FIRST.

PRINCIPLE 2:
PRESERVE WORKING FUNCTIONALITY.

PRINCIPLE 3:
DO NOT MODIFY THE EXISTING WORKING DESIGN & BRANDING FEATURE.

PRINCIPLE 4:
CUSTOMER EXPERIENCE SHOULD BE ONE PLACE FOR THE COMPLETE MARKETING LIFECYCLE.

PRINCIPLE 5:
ADMIN SHOULD BE ABLE TO OPERATE THE PLATFORM WITHOUT CONSTANT CODE CHANGES FOR NORMAL CONFIGURATION.

PRINCIPLE 6:
PUBLIC WEBSITE MUST BE DYNAMIC, INTERACTIVE, PRODUCT-LED, FAST, AND TRUTHFUL.

PRINCIPLE 7:
DO NOT FABRICATE DATA.

PRINCIPLE 8:
DO NOT CREATE DUPLICATE SYSTEMS.

PRINCIPLE 9:
SERVER-SIDE AUTHORIZATION IS AUTHORITATIVE.

PRINCIPLE 10:
TENANT ISOLATION IS NON-NEGOTIABLE.

PRINCIPLE 11:
MEASURE PERFORMANCE BEFORE AND AFTER CHANGES.

PRINCIPLE 12:
DO NOT MAKE THE APPLICATION SLOWER IN ORDER TO MAKE IT LOOK MORE FEATURE-RICH.

===============================================================
73. START NOW
===============================================================

FIRST ACTION ONLY:

AUDIT.

Inspect:

1. repository
2. customer routes
3. admin routes
4. landing implementation
5. landing PDF/reference
6. Prisma schema
7. migrations
8. database indexes
9. Redis usage
10. BusinessContextService
11. RSC boundaries
12. useEffect fetches
13. API waterfalls
14. content pagination
15. analytics queries
16. calendar queries
17. BullMQ
18. AI generation flow
19. RBAC
20. entitlement system
21. existing Design & Branding
22. existing admin Platform
23. existing public-content/admin-content capabilities

Create:

CURRENT_STATE.md
PERFORMANCE_BASELINE.md
LANDING_AUDIT.md
ADMIN_GAP_ANALYSIS.md

DO NOT begin broad UI redesign before the performance audit is complete.

DO NOT modify Design & Branding.

DO NOT create duplicate systems.

DO NOT use destructive database operations.

AFTER THE AUDIT:

Produce a prioritized execution plan:

P0 — PERFORMANCE / SECURITY / DATA INTEGRITY
P1 — CORE PRODUCT / NAVIGATION
P2 — LANDING / ADMIN / UX
P3 — OPTIONAL ENHANCEMENTS

Then execute P0 first.
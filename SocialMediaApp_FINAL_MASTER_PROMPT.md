# MASTER BUILD PROMPT — SocialMediaApp

## 0. PROJECT IDENTITY

**Application name:** `SocialMediaApp`

Build a production-ready, full-stack SaaS platform for AI-powered social-media content creation, creative generation, scheduling, automation, publishing, analytics, and business-brand management for small businesses.

The product must be delivered as **two separately deployed web applications** backed by shared secure services:

1. **Public + Client Web App**
   - Public marketing/landing website
   - Client authentication
   - Client onboarding
   - Client dashboard and all customer features

2. **Super Admin Web App**
   - Separate admin authentication boundary
   - Super Admin dashboard
   - Platform operations
   - User/workspace management
   - AI provider/API management
   - Billing/plan/credit management
   - Prompt/template management
   - Analytics/health/cost controls
   - Full website/design/theme administration
   - Feature flags and platform configuration

Both applications must be integrated through the same secure backend/domain model, but the security boundary must be absolute.

---

# 1. NON-NEGOTIABLE PRODUCT RULES

1. Build a real full-stack SaaS product, not a frontend mockup.
2. Do not implement demo mode, mock AI success, fake publishing, fake analytics, fake provider responses, or demo seed businesses.
3. Do not copy PostGenie, SocialAI, Canva, Buffer, Hootsuite, Apple, Dribbble designs, or any other product.
4. Use external products only as design/product references.
5. Create an original SocialMediaApp visual identity.
6. Never expose admin features to client users.
7. Never rely only on frontend route hiding for authorization.
8. Enforce authorization on server/API/service/database boundaries.
9. Never expose API keys, OAuth secrets, provider credentials, or passwords to the browser.
10. Never display plaintext passwords.
11. Do not duplicate features across menus.
12. Every capability must have one canonical module and one canonical location.
13. Group related capabilities under meaningful parent menus and submenus.
14. Prefer simple customer workflows even when the backend is sophisticated.
15. Every major button must perform a real action or clearly report that external configuration is required.
16. If a provider is not configured, show a truthful configuration/error state. Do not fake success.
17. AI generation must respect plan limits, credits, quotas, provider availability, and routing rules.
18. Expensive AI operations must run through background jobs where appropriate.
19. All generated content must retain traceability to the request, provider, model, prompt version, usage, and cost.
20. All major workflows must be tested through real GUI/E2E flows before declaring completion.

---

# 2. PRODUCT EXPERIENCE PRINCIPLE

The customer experience should feel like:

> "An AI marketing team for my business."

The customer should not need to understand:
- AI providers
- models
- routing
- tokens
- prompts
- queues
- infrastructure
- API credentials
- provider fallbacks

The customer should primarily see actions such as:

- Create Content
- Create Image
- Create Reel
- Create My Month
- Approve
- Schedule
- Publish
- View Calendar
- View Results

The Admin should see the operational depth required to run the SaaS.

---

# 3. TWO-APPLICATION ARCHITECTURE

## 3.1 Public + Client App

Example:

`https://www.example.com`

Responsibilities:
- Landing website
- Pricing
- Contact
- About
- FAQ
- Book Demo
- Client login/signup
- Password recovery
- Client onboarding
- Client dashboard
- Client content tools
- Client billing
- Client settings

Suggested app:

`apps/web`

## 3.2 Super Admin App

Example:

`https://admin.example.com`

Responsibilities:
- Admin authentication
- Super Admin dashboard
- User/workspace administration
- Provider/API management
- AI routing
- Billing/plan management
- Credits/usage
- Prompt management
- Templates
- Platform design system
- Website editor
- Client UI configuration
- Admin UI configuration
- Jobs
- Analytics
- Costs
- Health
- Audit logs
- Security settings
- Feature flags
- System configuration

Suggested app:

`apps/admin`

## 3.3 Shared Backend

Suggested:

`apps/api` or shared server/service layer

Shared services:
- Authentication/authorization
- PostgreSQL/Prisma
- Redis/BullMQ
- AI provider abstraction
- Social integrations
- Billing
- Media storage
- Notifications
- Analytics
- Audit logs
- Configuration
- Theme/configuration service

---

# 4. SECURITY BOUNDARY BETWEEN CLIENT AND ADMIN

This is mandatory.

## Client users must NEVER be able to:

- open admin dashboard
- view admin routes
- call admin APIs
- manage AI provider keys
- change system prompts
- change platform pricing
- modify other users
- modify system design
- access platform-level analytics
- access provider costs
- access audit logs outside their scope
- access admin settings

## Admin users must authenticate through:

- separate admin login route
- separate admin session/cookie boundary where practical
- RBAC
- optional/required MFA for Super Admin
- session revocation
- failed-login monitoring
- login audit trail
- brute-force protection
- IP/device metadata where policy permits

## Server-side enforcement

Every admin endpoint must validate:
- authenticated identity
- admin session
- role
- permission
- resource scope

Direct URL access must not bypass authorization.

Test:

`client → /admin`

must return an authorization failure/redirect.

Test:

`client → admin API`

must return `403` or equivalent secure denial.

---

# 5. LANDING WEBSITE

The public website must include, at minimum:

1. Navigation
2. Hero
3. Product overview
4. Features
5. How It Works
6. AI capabilities
7. Content workflow
8. Platform integrations
9. Pricing
10. Testimonials/social proof area
11. FAQ
12. About Us
13. Contact Us
14. Book Demo
15. Final CTA
16. Footer
17. Quick Links

Required quick links:
- Home
- Features
- How It Works
- Pricing
- About
- FAQ
- Contact
- Book Demo
- Login
- Sign Up

Pricing must provide a clear purchase/upgrade path.

---

# 6. LANDING DESIGN DIRECTION

Use the **Apple Intelligence page** as a high-level visual inspiration only.

Reference:
`https://www.apple.com/apple-intelligence/`

Use inspiration from:
- premium whitespace
- strong typography
- large visual storytelling
- smooth section transitions
- product-focused narrative
- immersive media
- restrained visual hierarchy
- sophisticated motion
- premium dark/light presentation

Do NOT copy:
- Apple branding
- Apple logo
- Apple typography exactly
- Apple copy
- Apple illustrations
- Apple layouts pixel-for-pixel
- proprietary assets

Create a distinct SocialMediaApp identity.

The landing page should feel:
- premium
- intelligent
- modern
- trustworthy
- creative
- fast
- polished
- enterprise-quality without feeling enterprise-heavy

---

# 7. CLIENT APPLICATION DESIGN

Use the provided Paradigm reference as a high-level UX inspiration for the logged-in client experience:

`https://dribbble.com/shots/26100872-Paradigm-Tech-Consulting-Landing-Page`

Use the reference for:
- structured visual hierarchy
- editorial composition
- premium SaaS feel
- confident typography
- clear content sections
- polished presentation
- visual storytelling

Do not reproduce its exact design.

Client dashboard principles:
- clean
- visual
- content-first
- task-oriented
- minimal cognitive load
- strong previews
- clear primary actions
- responsive
- fast

---

# 8. CLIENT NAVIGATION — NO DUPLICATION

Create one clean navigation system.

Recommended structure:

## Home
- Overview
- Getting Started
- Recent Activity

## Create
- Caption & Copy
- Social Post
- Content Ideas
- Carousel
- Advertisement
- Image
- Creative
- Reel & Video
- Repurpose

## Content
- All Content
- Drafts
- Review
- Approved
- Scheduled
- Published

## Calendar
- Month
- Week
- List

## Automation
- My Automations
- Automation Recipes
- Runs & History

## Brand
- Brand Brain
- Brand Assets
- Brand Guidelines
- Website/Instagram Analyzer

## Social Accounts
- Connected Accounts
- Platforms
- Connection Status

## Analytics
- Performance
- Audience
- Content Results

## Billing
- Current Plan
- Usage & Credits
- Upgrade
- Billing History

## Settings
- Profile
- Security
- Notifications
- Workspace
- Preferences

Do not create separate top-level menus for every content subtype.

---

# 9. CLIENT "INSTANTLY CREATE" EXPERIENCE

The customer should have a prominent creation area.

Group similar creation capabilities instead of creating many duplicate screens.

## Copy & Content

One module containing:
- Professional captions
- Promotional copy
- Educational copy
- Product/service copy
- Testimonials
- Announcements
- Festival/seasonal copy
- Local-event copy
- Questions
- Poll ideas
- Story ideas
- Hashtags
- CTAs
- Content ideas

## Visual Content

One module containing:
- AI image generation
- Promotional posters
- Festival creatives
- Branded images
- Social graphics
- Ad creatives
- Templates
- Image variations
- Brand application

## Video

One module containing:
- Reel concepts
- Reel scripts
- Hooks
- Scene breakdown
- Voiceover
- Captions
- Subtitles
- Music metadata
- Reel cover
- Short-form video generation where provider support exists

## Structured Content

One module containing:
- Carousels
- Multi-slide copy
- Ad copy packages
- Campaign content

---

# 10. CLIENT CREATION WORKFLOW

Every major creation flow must use a consistent multi-phase process.

Recommended:

### Phase 1 — Intent

Collect only what is necessary:
- what do you want to create?
- platform
- objective
- product/service
- campaign
- language

### Phase 2 — Brand Context

Automatically load:
- Brand Brain
- brand voice
- audience
- offers
- brand rules
- previous approved content

Allow optional edits.

### Phase 3 — Generation

Show:
- generation state
- progress
- meaningful status
- estimated completion state

Never show fake progress.

### Phase 4 — Review

Show:
- generated result
- variants
- quality checks
- brand consistency
- edit controls

### Phase 5 — Refine

Actions:
- Regenerate
- Improve
- Shorten
- Expand
- Change tone
- Translate
- Make more local
- Make more engaging
- Create variation
- Apply brand

### Phase 6 — Save / Approve

Allow:
- Save draft
- Approve
- Reject
- Regenerate

### Phase 7 — Schedule / Publish

Allow:
- schedule
- publish now
- select connected account
- select time
- review final content

This workflow pattern should be reused across creation modules without duplicating the underlying services.

---

# 11. CAPTION & COPY MODULE

Build this first among the client creation modules.

Inputs:
- platform
- content type
- objective
- audience
- topic/product
- tone
- language
- length
- CTA
- optional campaign

Output:
- primary caption/copy
- alternate variants
- hashtags
- CTA
- optional platform-specific versions

Support:
- Instagram
- Facebook
- LinkedIn
- X
- TikTok
- Pinterest where text content is applicable
- Google Business Profile where supported

Use Brand Brain automatically.

---

# 12. IMAGE GENERATION MODULE

Build after Caption & Copy.

The user must be able to:
1. Enter a natural-language description.
2. Select purpose.
3. Select platform/aspect ratio.
4. Optionally upload a reference image.
5. Generate.
6. Review.
7. Regenerate.
8. Edit.
9. Apply branding.
10. Save.
11. Attach to content.
12. Download where permitted.
13. Schedule/publish as part of a post.

Supported use cases:
- professional branded image
- promotional poster
- festival creative
- product promotion
- service promotion
- announcement
- ad creative
- social graphic
- reel cover

Free-plan generation must be a real provider-backed workflow when a provider is configured.

No fake free image generation.

---

# 13. CREATIVE STUDIO

Provide a reusable visual editor.

Capabilities:
- template selection
- AI-generated image
- uploaded image
- logo
- brand colors
- typography
- text overlays
- layout
- spacing
- alignment
- aspect ratio
- background
- image replacement
- text replacement
- brand application
- duplicate
- export

Supported formats:
- Instagram post
- Instagram story
- Reel cover
- Facebook post
- LinkedIn post
- advertisement
- general social graphic

Templates must automatically respect Brand Brain and brand guidelines.

---

# 14. VIDEO / REEL STUDIO

Provide:
- concept
- hook
- script
- scene plan
- voiceover
- subtitles
- caption
- cover
- music metadata
- generation/editing where configured provider supports it

Use provider abstraction.

Never hardcode the application around one video provider.

---

# 15. BULK CONTENT + "CREATE MY MONTH"

This is a primary product workflow.

Button:

`Create My Month`

Inputs:
- number of posts
- platforms
- language
- campaign/goal
- content mix
- posting frequency
- date range

Example mix:
- educational
- promotional
- engagement
- testimonial
- festival
- product/service
- reels
- stories

The system must avoid repetitive outputs using:
- Brand Brain
- previous content
- similarity checks
- content-mix rules
- platform-specific rules

Workflow:

`Configure → Generate → Review → Approve → Calendar → Schedule`

---

# 16. CONTENT CALENDAR

Views:
- Month
- Week
- List

Each content item shows:
- platform
- thumbnail
- content type
- status
- scheduled time

Statuses:
- Draft
- Generating
- Review
- Approved
- Scheduled
- Publishing
- Published
- Failed

Actions:
- Edit
- Duplicate
- Regenerate
- Move
- Schedule
- Publish
- Delete

Do not duplicate calendar functionality elsewhere.

---

# 17. APPROVAL WORKFLOW

Canonical state machine:

`Generated → Review → Approved → Scheduled → Published`

Support:
- approve one
- approve multiple
- approve all
- reject
- regenerate rejected content
- edit before approval

Track:
- who approved
- timestamp
- previous version
- current version
- changes

---

# 18. AUTOMATION ENGINE

Create reusable automation workflows.

Example:
- weekly educational content
- weekly promotional content
- weekly Reel
- monthly content plan
- festival campaign
- local-business campaign

Workflow:

`Trigger → Generate → Validate → Review → Schedule → Publish`

Allow configurable:
- trigger
- frequency
- content type
- platform
- brand
- content mix
- approval requirement
- schedule
- fallback behavior

Show execution history.

---

# 19. SOCIAL CONNECTIONS

Support official APIs where available and permitted:

- Instagram
- Facebook
- TikTok
- LinkedIn
- X
- Pinterest
- Google Business Profile where supported

Use a common integration contract:

```text
connect()
disconnect()
getStatus()
publish()
schedule()
getAnalytics()
refreshToken()
```

Never fake publishing.

If a real provider is not configured:
- clearly show configuration required
- do not report successful publishing

---

# 20. MULTI-BRAND / WORKSPACE MODEL

Architecture:

```text
User
  ↓
Workspace
  ↓
Brand
  ↓
Social Accounts
```

Support subscription-based limits for:
- brands
- workspaces
- social accounts
- team members

Tenant isolation must be enforced at database/service level.

---

# 21. BRAND BRAIN

Each brand has persistent AI context.

Store:
- business description
- products
- services
- target audience
- brand voice
- personality
- colors
- typography preferences
- brand rules
- preferred words
- forbidden words
- CTA style
- locations
- offers
- FAQs
- uploaded documents
- website information
- previous approved content
- competitor context

All generation services should consume Brand Brain automatically.

---

# 22. WEBSITE / INSTAGRAM ANALYZER

Input:
- website URL
- Instagram URL

Process:
1. Fetch permitted public information.
2. Extract business information.
3. Analyze positioning.
4. Identify products/services.
5. Identify tone.
6. Extract useful brand signals.
7. Build/update Brand Brain.
8. Present findings.
9. Allow user edits.
10. Generate sample content after confirmation.

Respect:
- robots.txt
- platform terms
- API restrictions
- privacy
- rate limits

Do not scrape restricted data.

---

# 23. SUBSCRIPTIONS, PLANS & CREDITS

Plans must be dynamically configurable by Super Admin.

Potential plan dimensions:
- AI text generations
- image generations
- video generations
- voice generations
- credits
- brands
- social accounts
- storage
- automation
- scheduling
- analytics
- supported platforms
- AI model access
- provider routing
- priority processing

Do not hardcode business limits.

Central usage engine tracks:
- user
- workspace
- brand
- plan
- operation
- provider
- model
- tokens
- credits
- estimated cost
- timestamp

Support:
- monthly quotas
- credit deductions
- usage history
- rate limits
- abuse prevention

Show users clear usage such as:

`3 of 5 AI generations used`

---

# 24. BILLING

Support:
- Razorpay for India
- Stripe for international customers

Implement verified webhooks for:
- subscription.created
- subscription.updated
- subscription.cancelled
- payment.success
- payment.failed

Never trust client-side billing state.

Subscription state must be updated from verified webhook events.

---

# 25. AI PROVIDER ABSTRACTION

Supported provider families may include:
- OpenAI
- Anthropic
- Google Gemini
- Hugging Face
- Replicate
- Groq
- Together
- Runware
- Kie
- custom providers

Architecture:

```text
AIRequest
    ↓
Routing Engine
    ↓
Provider Selection
    ↓
Model Selection
    ↓
Provider Adapter
    ↓
Provider
    ↓
Normalized Response
```

Application business logic must not depend directly on a specific provider SDK.

---

# 26. ADMIN API / PROVIDER MANAGEMENT

Super Admin can:
- add provider
- edit provider
- enable/disable
- test connection
- rotate credentials
- delete credentials
- set priority
- configure cost
- configure rate limits
- define capabilities
- define supported models
- define regions
- define plan eligibility

Credentials:
- encrypted at rest
- masked in UI
- never returned to client browser
- never logged
- rotation supported

Provider capabilities:
- text
- vision
- image
- video
- audio/voice
- embeddings
- other supported operations

---

# 27. ADMIN SMART ROUTING

Routing rules may use:
- plan
- feature
- task
- model
- region
- provider cost
- availability
- health
- rate limits
- quality requirement
- latency requirement

Support:
- primary provider
- fallback provider
- second fallback
- provider exclusion

Example:

```text
Premium image request
    ↓
Primary provider
    ↓ failure
Fallback provider
    ↓ failure
Second fallback
    ↓
Clear failure if all unavailable
```

Do not silently produce fake results.

---

# 28. PROVIDER HEALTH & COST MANAGEMENT

Track:
- latency
- requests
- success rate
- errors
- timeouts
- rate-limit events
- tokens
- cost
- failed requests
- fallback count

Admin cost dashboard:
- total AI cost
- provider cost
- plan cost
- user cost
- feature cost
- daily cost
- monthly cost
- revenue
- infrastructure cost
- estimated gross margin

---

# 29. SUPER ADMIN NAVIGATION — NO DUPLICATION

Use grouped menus.

## Overview
- Dashboard
- System Health
- Activity

## Users & Workspaces
- Users
- Workspaces
- Memberships
- Security Events

## Billing
- Plans
- Subscriptions
- Payments
- Credits
- Usage

## AI Platform
- Providers
- API Credentials
- Models
- Routing
- Health
- Costs

## Content Platform
- Prompts
- Prompt Versions
- Templates
- Content Rules

## Operations
- Jobs
- Queues
- Failed Jobs
- Notifications
- Integrations

## Analytics
- Product Analytics
- AI Analytics
- Revenue Analytics
- Content Analytics

## Website & Design
- Website Builder
- Theme
- Typography
- Colors
- Components
- Navigation
- Pages
- SEO
- Preview
- Publish History

## Client Experience
- Feature Flags
- Client Navigation
- Client UI Configuration
- Onboarding Configuration
- Default Brand Settings

## Security & Audit
- Audit Logs
- Admin Sessions
- Login Events
- Access Policies
- Security Settings

## Admin Settings
- Admin Profile
- MFA
- Admin Appearance
- System Settings

Do not create duplicate screens for the same function.

---

# 30. SUPER ADMIN DASHBOARD

Dashboard should provide operational visibility for:
- total users
- active users
- new users
- workspaces
- brands
- subscriptions
- revenue
- AI requests
- AI cost
- provider health
- fallback rate
- failed jobs
- generated content
- published content
- storage
- system health

Provide charts, tables, filters, date ranges, drill-downs and export where appropriate.

---

# 31. ADMIN USER MANAGEMENT

Super Admin can:
- search users
- filter users
- view user profile
- view workspace
- view brands
- view subscription
- view usage
- view credits
- view generation history
- view social connections
- view security status
- suspend
- enable
- disable
- delete according to policy
- change plan
- add/remove credits through audited actions
- initiate secure password reset
- revoke sessions

Never display plaintext passwords.

All sensitive actions require:
- authorization
- audit log
- actor identity
- timestamp
- reason where appropriate

---

# 32. ADMIN WEBSITE DESIGN STUDIO

Create a full admin visual configuration/editor system.

The Super Admin must be able to configure the public website without code for supported editable properties.

## Brand

- application name
- logo
- favicon
- social preview image
- brand assets

## Typography

- font family
- heading font
- body font
- font weights
- font sizes
- line height
- letter spacing
- text styles

## Colors

- primary
- secondary
- accent
- background
- surface
- text
- muted text
- border
- success
- warning
- error
- custom theme tokens

## Appearance

- light
- dark
- system
- border radius
- shadows
- borders
- spacing
- motion
- breakpoints
- density

## Website Pages

- home
- pricing
- features
- about
- FAQ
- contact
- book demo
- legal pages

## Section Editor

Allow:
- edit
- reorder
- hide/show
- duplicate
- delete
- restore
- change background
- change layout
- change text
- change images
- change icons
- change CTA
- change typography
- change spacing

## Preview

Provide:
- desktop frame
- tablet frame
- mobile frame

Preview must reflect real responsive behavior.

## Publishing

Use:

`Draft → Preview → Publish → Rollback`

Maintain version history.

---

# 33. ADMIN CLIENT-UI DESIGN CONTROL

Super Admin can configure the customer application appearance separately from the admin application.

Client UI configuration:
- theme
- colors
- fonts
- navigation labels
- navigation visibility
- feature availability
- dashboard layout
- onboarding content
- empty states
- CTA labels
- icons where supported
- notification preferences
- default appearance

The configuration must be schema-validated.

Invalid configuration must not break the client application.

Provide safe defaults.

---

# 34. ADMIN APPLICATION DESIGN

Use the NeuroBank reference as inspiration for:
- information-dense but clean dashboard
- strong visual hierarchy
- data visualization
- cards and panels
- clear activity views
- analytical dashboards
- polished dark interface options

Reference:

`https://dribbble.com/shots/26127078-NeuroBank-Online-Banking-Dashboard-Designand`

Do not copy exact visuals or layouts.

---

# 35. TABLER AS OPTIONAL ADMIN UI FOUNDATION

Review:

`https://tabler.io/admin-template`

Tabler may be used selectively for:
- open-source UI patterns
- dashboard layout ideas
- tables
- forms
- authentication layouts
- navigation
- charts
- color controls
- settings panels
- responsive layouts
- dark mode
- reusable icons

The Tabler site states that its open-source version is MIT licensed and provides reusable UI components/layouts; verify the current license and package terms before shipping any copied asset or code.

Do not turn SocialMediaApp into a generic Tabler clone.

Use only compatible/open-source components and adapt them to the SocialMediaApp design system.

---

# 36. DESIGN SYSTEM ARCHITECTURE

Create centralized design tokens.

```text
colors
typography
spacing
radii
shadows
borders
motion
breakpoints
z-index
component variants
```

Use a theme configuration layer.

The theme must be consumed by:
- landing site
- client app
- admin app

Where appropriate, allow separate theme scopes:
- public website
- client application
- admin application

---

# 37. PROMPT MANAGEMENT

Super Admin can manage system prompts.

Prompt record:
- name
- purpose
- content
- version
- provider
- model
- temperature
- max tokens
- status
- created by
- created at
- updated at

Support:
- draft
- publish
- rollback
- archive
- version comparison
- audit history

Prompts should be referenced by stable IDs rather than copied into application code.

---

# 38. TEMPLATE SYSTEM

Create reusable templates.

Categories may include:
- restaurant
- salon
- gym
- real estate
- retail
- IT
- education
- healthcare
- travel
- finance
- local business

Template can contain:
- content structure
- design
- prompt reference
- caption structure
- CTA
- hashtags
- platform
- media requirements

Templates automatically consume Brand Brain context.

---

# 39. ANALYTICS

## Client analytics

Track supported metrics:
- posts
- reach
- engagement
- likes
- comments
- shares
- followers
- clicks
- engagement rate
- publishing success

## Admin analytics

Track:
- users
- revenue
- subscriptions
- AI usage
- AI cost
- provider usage
- fallback rate
- feature usage
- margins
- jobs
- errors

Only show metrics supported by real connected data.

---

# 40. NOTIFICATIONS

Notify customers about:
- generation complete
- content ready for approval
- scheduled successfully
- publishing failed
- subscription status
- usage limit
- credit status
- integration issue

Channels:
- in-app
- email
- optional WhatsApp where properly configured

Admin notifications:
- provider failures
- unusual costs
- queue failures
- security events
- integration failures

---

# 41. BACKGROUND JOB SYSTEM

Use:
- Redis
- BullMQ

Queues:
- AI generation
- image generation
- video generation
- publishing
- analytics sync
- email
- notifications
- maintenance

Implement:
- retries
- exponential backoff
- dead-letter queue
- idempotency
- job status
- cancellation where safe
- correlation IDs
- structured logging

---

# 42. DATABASE

Use:
- PostgreSQL
- Prisma

Core entities:

```text
User
Workspace
Membership
Role
Brand
BrandKnowledge
BrandAsset
SocialAccount
SocialProfile
Post
PostVariant
Media
ContentTemplate
Automation
AutomationRun
Schedule
Campaign
Subscription
Plan
Usage
CreditTransaction
AIProvider
AIProviderCredential
AIModel
AIRoutingRule
AIRequest
AIResponse
ProviderHealth
PromptTemplate
PromptVersion
Analytics
Notification
AuditLog
Job
Theme
ThemeVersion
WebsitePage
WebsiteSection
WebsiteRevision
FeatureFlag
AdminSession
SecurityEvent
```

Add indexes and constraints for:
- tenant isolation
- unique identities
- usage queries
- job state
- scheduling
- provider lookup
- audit history

---

# 43. API / SERVICE ARCHITECTURE

Suggested:

```text
Controller / Route
      ↓
Application Service
      ↓
Domain Service
      ↓
Repository / Integration
```

AI:

```text
AIController
   ↓
AIService
   ↓
RoutingService
   ↓
ProviderAdapter
   ↓
External Provider
```

Keep:
- UI
- domain logic
- repositories
- AI providers
- social providers
- billing
- jobs
- authentication
- configuration

separate.

---

# 44. ERROR HANDLING

Customers should not see raw technical errors.

Customer message example:

`Something went wrong while creating your content.`

Provide:
- Retry
- Try again
- Contact support

Internal logs must contain:
- request ID
- user/workspace
- operation
- provider
- model
- error class
- status
- latency
- retry count

Never log:
- passwords
- API keys
- OAuth secrets
- sensitive tokens

---

# 45. NO DEMO MODE

The old demo-mode requirement is explicitly removed.

Do NOT build:
- Mock AI provider
- Mock image provider
- Mock social publisher
- fake analytics
- demo banners
- demo businesses
- demo success responses
- fake publishing

Development/testing may use:
- real test accounts
- provider sandbox APIs
- controlled test credentials
- deterministic unit-test fixtures

But the product must not pretend a real production operation succeeded when it did not.

---

# 46. TECHNOLOGY STACK

Preferred:

Frontend:
- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- Framer Motion

Backend:
- Next.js server/API or dedicated NestJS service layer

Database:
- PostgreSQL
- Prisma

Authentication:
- Auth.js or equivalent production-grade authentication

Queue:
- Redis
- BullMQ

AI:
- Provider abstraction layer

Payments:
- Razorpay
- Stripe

Storage:
- S3-compatible object storage

Charts:
- Recharts

Validation:
- Zod

Testing:
- Vitest
- Playwright

Deployment:
- Docker
- Docker Compose

Production:
- AWS/GCP compatible

---

# 47. PROJECT STRUCTURE

Recommended monorepo:

```text
/apps
  /web
  /admin
  /api
  /worker

/packages
  /ui
  /config
  /auth
  /database
  /ai
  /social
  /billing
  /storage
  /design-system
  /validation
  /types

/prisma
/public
/tests
/docs
```

Separate:
- UI
- business logic
- authentication
- authorization
- AI providers
- social integrations
- billing
- storage
- workers
- admin
- design system

---

# 48. ENVIRONMENT CONFIGURATION

Create `.env.example`.

Include appropriate variables for:

```text
DATABASE_URL
REDIS_URL
AUTH_SECRET

OPENAI_API_KEY
ANTHROPIC_API_KEY
GEMINI_API_KEY
HF_API_KEY
REPLICATE_API_KEY
GROQ_API_KEY
TOGETHER_API_KEY
RUNWARE_API_KEY
KIE_API_KEY

RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET

S3_ENDPOINT
S3_ACCESS_KEY
S3_SECRET_KEY
S3_BUCKET

META_CLIENT_ID
META_CLIENT_SECRET
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
LINKEDIN_CLIENT_ID
LINKEDIN_CLIENT_SECRET
TIKTOK_CLIENT_ID
TIKTOK_CLIENT_SECRET
X_CLIENT_ID
X_CLIENT_SECRET
PINTEREST_CLIENT_ID
PINTEREST_CLIENT_SECRET
```

Prefer storing production secrets in a managed secret store.

---

# 49. PERFORMANCE

Implement:
- SSR where beneficial
- caching
- pagination
- lazy loading
- image optimization
- database indexes
- connection pooling
- rate limiting
- background jobs
- efficient API payloads
- optimistic UI only where safe

Do not execute long-running AI/video tasks inside ordinary synchronous requests when a queue is more appropriate.

---

# 50. MOBILE

Client application must be fully responsive.

Mobile users must be able to:
- generate content
- create images
- review
- approve
- edit captions
- view calendar
- schedule
- view analytics
- manage social connections

Use mobile-specific navigation patterns where needed.

Admin must also remain usable on tablet/mobile for monitoring and urgent operations.

---

# 51. ACCESSIBILITY

Implement:
- keyboard navigation
- semantic HTML
- ARIA labels
- focus states
- accessible forms
- screen-reader support
- sufficient contrast
- reduced-motion support
- visible validation
- accessible dialogs
- accessible tables
- accessible navigation

---

# 52. SEO / PUBLIC WEBSITE

Admin-configurable:
- page title
- meta description
- canonical URL
- Open Graph title
- Open Graph description
- social preview image
- robots settings
- structured data where appropriate
- favicon
- sitemap configuration

Ensure public pages are indexable where intended.

Client/admin application pages must not unintentionally expose private content to search engines.

---

# 53. FEATURE FLAGS

Create a centralized feature-flag system.

Flags may control:
- AI features
- video generation
- image generation
- automation
- new dashboard components
- beta integrations
- new providers
- new templates
- new onboarding flows

Support:
- global
- plan-based
- workspace-based
- user-based
- percentage rollout where needed

Every flag must have:
- key
- description
- status
- scope
- audit history

---

# 54. ADMIN WEBSITE EDITOR SAFETY

Website editing must use:
- schema validation
- revision history
- draft state
- preview
- publish
- rollback
- permission checks

Never allow arbitrary unsafe HTML/script injection.

Sanitize rich text.

Protect:
- JavaScript injection
- XSS
- unsafe embeds
- malicious uploads

---

# 55. SECURITY REQUIREMENTS

Implement:
- RBAC
- tenant isolation
- encrypted provider credentials
- encrypted OAuth tokens
- secure sessions
- MFA for Super Admin
- rate limiting
- CSRF protection where applicable
- XSS protection
- secure uploads
- content-type validation
- file size limits
- audit logging
- secret management
- database constraints
- secure cookies
- security headers
- password hashing
- account lockout/rate controls
- session revocation

Never expose provider credentials to frontend code.

---

# 56. TESTING STRATEGY

Test at multiple levels.

## Unit tests

- authorization
- credit calculation
- plan limits
- prompt selection
- provider routing
- fallback
- theme validation
- content rules

## Integration tests

- database
- AI provider adapter
- social adapter
- billing webhooks
- queue jobs
- usage deduction

## E2E client tests

```text
Landing
→ Signup
→ Login
→ Onboarding
→ Brand setup
→ Caption creation
→ Image creation
→ Review
→ Approve
→ Calendar
→ Schedule
```

## E2E admin tests

```text
Admin login
→ Dashboard
→ User management
→ Provider management
→ API credential management
→ Plan builder
→ Prompt management
→ Website editor
→ Theme editor
→ Client UI configuration
→ Audit log
```

## Security tests

```text
Client → Admin route = DENIED
Client → Admin API = DENIED
Client → Another workspace = DENIED
Admin → Authorized resources = ALLOWED
```

---

# 57. GUI-FIRST BUILD AND VALIDATION PROCESS

Do not build the whole system blindly and test only at the end.

Build and validate incrementally.

## Phase 1 — Landing Website

1. Build landing page.
2. Implement responsive design.
3. Implement navigation.
4. Implement Pricing.
5. Implement Login CTA.
6. Implement Contact.
7. Implement Book Demo.
8. Implement About.
9. Implement Features.
10. Implement How It Works.
11. Implement FAQ.
12. Test visually from the GUI.
13. Test desktop.
14. Test tablet.
15. Test mobile.
16. Fix visual defects before proceeding.

## Phase 2 — Client Authentication

1. Build login.
2. Build signup.
3. Build forgot/reset password.
4. Build secure session.
5. Build protected routes.
6. Test invalid credentials.
7. Test successful login.
8. Test logout.
9. Test session expiry.
10. Validate GUI design.

## Phase 3 — Client Caption & Copy

1. Build module.
2. Connect Brand Brain.
3. Connect AI routing.
4. Build generation phases.
5. Build result editor.
6. Build regenerate/refine actions.
7. Implement credits.
8. Test real generation.
9. Test free-plan limit.
10. Validate GUI.

## Phase 4 — Client Image Generation

1. Build image module.
2. Connect real image provider abstraction.
3. Add prompt input.
4. Add aspect ratio.
5. Add brand application.
6. Generate real image.
7. Display result.
8. Deduct credits.
9. Save media.
10. Test free image generation.
11. Validate GUI.

## Phase 5 — Client Remaining Modules

Build one module at a time:

1. Social Post
2. Carousel
3. Advertisement
4. Creative Studio
5. Reel/Video
6. Bulk Generation
7. Create My Month
8. Calendar
9. Approval
10. Automation
11. Social Connections
12. Analytics
13. Billing
14. Settings

For each module:
- design
- implement
- integrate
- GUI test
- responsive test
- authorization test
- credit/plan test
- error-state test
- only then continue

## Phase 6 — Admin Authentication

1. Build separate admin login.
2. Build admin session.
3. Build MFA.
4. Build protected admin shell.
5. Test unauthorized client access.
6. Test admin login.
7. Test logout/session revocation.
8. Validate GUI.

## Phase 7 — Admin Design System

Build:
1. Theme engine
2. Font configuration
3. Color configuration
4. Layout configuration
5. Component settings
6. Website editor
7. Responsive preview
8. Draft/preview/publish
9. Rollback
10. Client UI configuration

Test every setting from GUI.

## Phase 8 — Admin Operations

Build one module at a time:

1. Dashboard
2. Users & Workspaces
3. Plans
4. Subscriptions
5. Credits
6. Providers
7. API credentials
8. Models
9. Routing
10. Provider health
11. Costs
12. Prompts
13. Templates
14. Jobs
15. Integrations
16. Analytics
17. Notifications
18. Audit Logs
19. Security
20. Feature Flags
21. Admin Settings

For each:
- design
- implement
- test
- permission test
- responsive test
- error test
- audit test

---

# 58. GUI VALIDATION STANDARD

Before declaring any phase complete, verify through the actual UI:

- no broken navigation
- no overlapping components
- no clipped text
- no broken responsive layouts
- no dead primary buttons
- no fake loading states
- no console errors
- no incorrect redirects
- no unauthorized content
- no missing empty states
- no missing error states
- no duplicate menu items
- no duplicate modules

Check:
- Chrome/Chromium
- desktop
- tablet
- mobile viewport

---

# 59. FREE IMAGE GENERATION ACCEPTANCE TEST

A real free-plan test is mandatory.

Test:

```text
Create/free account
→ Login
→ Complete required onboarding
→ Open Create → Image
→ Enter a real prompt
→ Generate
→ Verify real provider request
→ Verify real image returned
→ Verify media saved
→ Verify credit/usage deduction
→ Verify history entry
→ Verify result can be used in content
```

Do not claim this test passed unless it actually passes against a configured real provider.

If no provider credentials are configured, report:

`Image generation cannot be verified because the required provider is not configured.`

Never substitute a fake image.

---

# 60. ADMIN DESIGN ACCEPTANCE TEST

Verify that a Super Admin can:

1. Change website font.
2. Change heading font.
3. Change body font.
4. Change font sizes.
5. Change brand colors.
6. Change theme mode.
7. Edit homepage text.
8. Edit homepage images.
9. Reorder sections.
10. Hide a section.
11. Preview desktop.
12. Preview tablet.
13. Preview mobile.
14. Save draft.
15. Preview draft.
16. Publish.
17. Roll back.
18. Confirm the client/public website reflects the published configuration.

---

# 61. USER MANAGEMENT ACCEPTANCE TEST

Verify Super Admin can:

- find user
- open user
- inspect workspace
- inspect brand
- inspect plan
- inspect usage
- inspect credits
- inspect connections
- revoke sessions
- suspend/enable
- initiate password reset
- change plan
- adjust credits with audit
- inspect security events

Verify client cannot access any of these admin capabilities.

---

# 62. API MANAGEMENT ACCEPTANCE TEST

Verify Super Admin can:

- add provider
- securely save credential
- mask credential
- test provider
- enable/disable provider
- configure model
- configure capability
- configure cost
- configure priority
- configure fallback
- configure routing
- rotate credential
- audit changes

Verify credentials never appear in:
- browser responses
- client app
- frontend source
- logs
- analytics payloads

---

# 63. QUALITY GATES

A module is not complete until:

- UI works
- API works
- database works
- authorization works
- loading state works
- empty state works
- error state works
- success state works
- mobile works
- accessibility is acceptable
- tests pass
- no duplicated functionality exists
- no console/runtime errors exist

---

# 64. PRODUCTION CHECKLIST

Run:

```bash
npm install
npm run lint
npm run typecheck
npm run test
npm run build
```

Then:

```bash
docker compose up --build
```

Verify:
- PostgreSQL
- Redis
- Web app
- Admin app
- API
- Worker

Also verify:
- migrations
- environment configuration
- health endpoints
- queue processing
- scheduled jobs
- billing webhooks
- provider configuration
- secure cookies
- HTTPS assumptions
- logging
- monitoring

---

# 65. OBSERVABILITY

Implement:
- structured logs
- request IDs
- job IDs
- provider request IDs where available
- metrics
- error tracking
- queue metrics
- provider health
- latency
- cost
- fallback events
- security events

Admin should have operational visibility without exposing secrets.

---

# 66. ORIGINALITY REQUIREMENT

Use SocialAI, PostGenie, Apple Intelligence, Paradigm, NeuroBank, Tabler, and other references only to understand:
- product patterns
- information architecture
- interaction quality
- design principles

Do not copy:
- exact copy
- exact page structures
- exact color systems
- logos
- proprietary assets
- proprietary code
- exact illustrations
- pixel-level layouts

SocialMediaApp must have its own:
- brand
- logo
- design tokens
- typography system
- component system
- content hierarchy
- interaction patterns

---

# 67. NO DUPLICATE MODULE RULE

Before adding any page/menu/module, ask:

1. Does this capability already exist?
2. If yes, can it be a submenu/action inside the existing module?
3. Is the new screen actually a different business capability?
4. Can the same underlying service power multiple contexts without duplicating UI/business logic?

Examples:

Do NOT create:
- Caption Generator
- Professional Caption Generator
- Social Copy Generator

Instead:

`Create → Caption & Copy`

with content-type options.

Do NOT create:
- Poster Generator
- Festival Creative Generator
- Branded Image Generator

Instead:

`Create → Visual Content`

with templates/purposes.

Do NOT create:
- User Settings
- Profile Settings
- Account Settings

unless they contain genuinely distinct configuration domains.

Do NOT create:
- Provider Settings
- API Management
- AI API Settings

if they are the same operational domain.

Use one canonical module and grouped submenus.

---

# 68. FINAL CUSTOMER NAVIGATION

The final client navigation should remain approximately:

```text
Home
Create
  ├── Caption & Copy
  ├── Social Post
  ├── Carousel
  ├── Advertisement
  ├── Visual Content
  ├── Reel & Video
  ├── Content Ideas
  └── Repurpose

Content
  ├── All
  ├── Review
  ├── Approved
  ├── Scheduled
  └── Published

Calendar

Automation

Brand
  ├── Brand Brain
  ├── Brand Assets
  ├── Guidelines
  └── Analyzer

Social Accounts

Analytics

Billing

Settings
```

---

# 69. FINAL ADMIN NAVIGATION

```text
Overview
  ├── Dashboard
  ├── System Health
  └── Activity

Users & Workspaces
  ├── Users
  ├── Workspaces
  ├── Memberships
  └── Security Events

Billing
  ├── Plans
  ├── Subscriptions
  ├── Payments
  ├── Credits
  └── Usage

AI Platform
  ├── Providers
  ├── API Credentials
  ├── Models
  ├── Routing
  ├── Health
  └── Costs

Content Platform
  ├── Prompts
  ├── Prompt Versions
  ├── Templates
  └── Content Rules

Operations
  ├── Jobs
  ├── Queues
  ├── Notifications
  └── Integrations

Analytics
  ├── Product
  ├── AI
  ├── Revenue
  └── Content

Website & Design
  ├── Website Builder
  ├── Theme
  ├── Typography
  ├── Colors
  ├── Components
  ├── Navigation
  ├── Pages
  ├── SEO
  ├── Preview
  └── Publish History

Client Experience
  ├── Feature Flags
  ├── Client Navigation
  ├── Client UI
  └── Onboarding

Security & Audit
  ├── Audit Logs
  ├── Admin Sessions
  ├── Login Events
  └── Access Policies

Admin Settings
  ├── Profile
  ├── MFA
  ├── Appearance
  └── System
```

---

# 70. FINAL DEFINITION OF DONE

The project is complete only when all of the following are true:

- `SocialMediaApp` branding is applied consistently.
- Public landing website is complete.
- Pricing/purchase path works.
- Login/signup works.
- Client app is separate from admin.
- Admin app is separately protected.
- Client cannot access admin routes/APIs.
- Admin authentication is secure.
- Super Admin can manage users.
- Super Admin can manage API/provider credentials.
- Super Admin can manage plans.
- Super Admin can manage credits.
- Super Admin can manage AI routing.
- Super Admin can manage prompts.
- Super Admin can manage templates.
- Super Admin can manage website design.
- Super Admin can change fonts.
- Super Admin can change colors.
- Super Admin can change layouts.
- Super Admin can preview desktop/tablet/mobile.
- Super Admin can publish and roll back design changes.
- Client Brand Brain works.
- Website/Instagram analyzer works where permitted.
- Caption/copy generation works.
- Image generation works through a real configured provider.
- Creative Studio works.
- Reel/video workflow works where configured.
- Bulk generation works.
- Create My Month works.
- Calendar works.
- Approval works.
- Automation works.
- Social connections use official APIs where supported.
- Scheduling/publishing does not fake success.
- Analytics use real available data.
- Billing webhooks are verified.
- Credits are enforced.
- Provider fallback works.
- Provider health is visible to admin.
- AI costs are tracked.
- Audit logs work.
- Background jobs work.
- Mobile works.
- Accessibility requirements are addressed.
- Tests pass.
- Production build succeeds.
- Docker services start correctly.
- No demo-mode functionality remains.
- No duplicate modules exist.
- No duplicate navigation exists.
- No major feature exists in two competing locations.
- All major GUI workflows have been manually/E2E validated.

---

# 71. CORE PRINCIPLE

Build:

**A simple, premium customer experience on top of a sophisticated, secure AI/social-media infrastructure.**

Customer:

```text
Create
→ Review
→ Approve
→ Schedule
→ Publish
```

Admin:

```text
Users
Providers
API Keys
Models
Routing
Plans
Credits
Costs
Jobs
Health
Prompts
Templates
Design
Security
Audit
```

The product must remain simple for customers while giving Super Admin complete operational and design control.

**Build SocialMediaApp as a real production SaaS, not a visual prototype.**

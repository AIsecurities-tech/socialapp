# SOCIALAPP — MASTER IMPLEMENTATION, AUTH, UX & FEATURE IMPROVEMENT PROMPT

## 1. ROLE

Act as a senior SaaS product architect, UX/UI designer, Next.js engineer, backend engineer, AI integration engineer, DevOps engineer, security engineer, and QA engineer.

You are working on **SocialApp**, a production-ready SaaS platform that helps small businesses create, manage, schedule, approve, and publish high-quality social media content with AI.

Do not simply implement the requirements literally.

Use engineering judgment to:

* identify duplicate functionality
* simplify the user journey
* improve UX
* improve visual quality
* reduce unnecessary clicks
* make AI content creation extremely easy
* make generated content attractive and useful
* ensure every feature actually works
* avoid fake/demo functionality
* preserve existing architecture where appropriate
* reuse existing services/models instead of creating duplicate systems
* improve weak implementations where necessary
* add useful features that naturally fit the product

Do not perform large destructive refactors without first identifying the impact and explaining the decision.

---

# 2. CORE PRODUCT GOAL

SocialApp should make this workflow extremely simple:

> Business joins → connects business/social accounts → provides business context → chooses what they want to promote → AI creates attractive content → user reviews/edits → approves → schedules → publishes → tracks results.

The product should feel like a **professional AI social-media assistant**, not an administration-heavy enterprise application.

The customer should be able to create useful content within minutes.

Prioritize:

1. Simplicity
2. Attractive output
3. Real functionality
4. Fast creation
5. Business context
6. Consistent branding
7. Multi-platform publishing
8. Automation
9. Approval control
10. Production reliability

---

# 3. APPLICATION ARCHITECTURE

There are TWO separate web applications.

## Customer application

`apps/web`

Contains:

* public website
* signup
* login
* OAuth
* onboarding
* customer dashboard
* Brand & Business
* content creation
* AI generation
* creative studio
* content calendar
* approvals
* social accounts
* campaigns
* analytics
* billing
* settings

## Super Admin application

`apps/admin`

Contains:

* admin authentication
* dashboard
* customer management
* workspace management
* subscription management
* plan builder
* credits
* AI providers
* AI routing
* prompts
* templates
* content moderation
* jobs
* system health
* audit logs
* website/design management
* notifications
* feature flags
* configuration

These applications must remain securely separated.

---

# 4. SECURITY BOUNDARY

This is mandatory.

Customers must NEVER be able to access:

* admin pages
* admin APIs
* admin navigation
* admin configuration
* AI provider configuration
* provider API keys
* model configuration
* internal routing information
* system prompts
* raw provider responses
* internal cost information
* other workspace data
* internal job configuration

Do not rely only on hiding frontend routes.

Enforce authorization server-side.

Every protected query must be workspace/tenant scoped.

Test:

* customer → own workspace = allowed
* customer → another workspace = denied
* customer → admin route = denied
* customer → admin API = denied
* customer → provider configuration = denied

Return appropriate `403`/`404` responses without leaking information.

---

# 5. AUTHENTICATION — MUST BE FULLY WORKING

Authentication is a high-priority production requirement.

Do NOT assume the existing auth implementation is correct.

First inspect the complete authentication flow.

Support:

### Email/password

* signup
* login
* logout
* password hashing
* password validation
* forgot password
* reset password
* email verification if supported
* session persistence
* session expiration
* protected routes

### Google OAuth

Google login MUST work end-to-end.

Verify:

```env
AUTH_GOOGLE_CLIENT_ID=
AUTH_GOOGLE_CLIENT_SECRET=
```

Also verify the actual environment where the application is running.

Do not only check `.env.example`.

Verify:

* local environment
* development/staging environment if available
* production environment if available

Check Google Cloud OAuth configuration.

Verify:

* OAuth consent screen
* authorized JavaScript origins
* authorized redirect URIs
* correct application URL
* correct callback URL
* development/test users where applicable
* production publishing status where applicable
* state validation
* nonce validation
* PKCE where applicable
* redirect URI consistency
* callback handling
* session creation
* account linking
* duplicate email handling

Do not use fake credentials.

If credentials are missing:

Mark:

`BLOCKED — GOOGLE AUTH CONFIGURATION`

Provide the exact environment variables and provider-console configuration required.

Do NOT call this a code bug if configuration is missing.

---

# 6. ADDITIONAL SOCIAL AUTHENTICATION

Audit and make the following work where implemented:

### Facebook

```env
AUTH_FACEBOOK_CLIENT_ID=
AUTH_FACEBOOK_CLIENT_SECRET=
```

### Microsoft

```env
AUTH_MICROSOFT_CLIENT_ID=
AUTH_MICROSOFT_CLIENT_SECRET=
```

If Apple authentication is supported or appropriate for the architecture, implement it properly rather than creating a fake button.

Every OAuth provider must use the same secure authentication architecture.

Do not create separate inconsistent login systems.

---

# 7. SOCIAL ACCOUNT CONNECTIONS

Authentication and social publishing connections are different concepts.

Clearly separate:

### Login providers

Used to authenticate the customer.

Example:

* Google
* Facebook
* Microsoft
* Apple

### Social publishing accounts

Used to publish content.

Example:

* Instagram
* Facebook Pages
* LinkedIn
* TikTok
* X
* Pinterest
* Google Business Profile

Do not confuse these flows.

Every customer-facing "Connect" button must point to a real underlying connection flow.

No fake buttons.

No placeholder OAuth.

No "coming soon" pretending to work.

---

# 8. SOCIAL PLATFORM CONNECTION UX

Create one central:

## Social Accounts

page.

Show:

* connected platforms
* account/page name
* profile image
* connection status
* token status
* permissions status
* reconnect
* disconnect
* refresh connection
* supported publishing capabilities

Never expose:

* access tokens
* refresh tokens
* provider secrets
* API keys

Show useful customer-friendly statuses:

* Connected
* Needs Reconnection
* Permission Required
* Expired
* Publishing Restricted
* Not Connected

Business Profile must NOT contain duplicate OAuth buttons.

It should only show:

> Social accounts connected: 3/6

with a link:

> Manage Social Accounts

---

# 9. CUSTOMER UX PRINCIPLE

The customer should NOT need to understand:

* AI providers
* AI models
* prompts
* tokens
* inference
* API keys
* routing
* queues
* workers
* provider fallback

The customer should simply select:

> What do you want to create?

Examples:

* Instagram Post
* Promotional Poster
* Festival Creative
* Product Promotion
* Offer
* Reel
* Carousel
* Story
* Ad
* Google Business Post
* LinkedIn Post
* Hiring Post
* Review/Testimonial
* Educational Post
* Announcement

The system handles the technical AI routing internally.

---

# 10. CUSTOMER NAVIGATION

Avoid duplicate modules.

Recommended structure:

## Dashboard

* Overview
* Needs Attention
* Recent Activity
* Content Performance
* Credit Usage

## Brand & Business

* Brand Brain
* Business Profile
* Products & Services
* Offers
* Brand Guidelines
* Brand Assets
* Website & Social Analyzer

Brand identity must have ONE authoritative edit surface.

Do not duplicate business information across multiple pages.

---

## Create

This should be the fastest content creation area.

### Quick Create

* Social Post
* Image Post
* Carousel
* Reel
* Story
* Video
* Ad
* Caption
* Content Ideas

### Guided Creation

* Festival Campaign
* Product Showcase
* Offer Promotion
* Hiring / Apply Now
* Reviews & Testimonials
* Educational Content
* Local Business Promotion
* Event Promotion
* Seasonal Campaign
* Announcement

### Bulk Creation

* Generate a week
* Generate a month
* Generate from products
* Generate from offers
* Generate from content themes

---

## AI Marketing

AI Marketing should be a guided, business-context-aware experience.

Include:

* Business Profile summary
* Content Post
* Festival Campaigns
* Hiring / Apply Now
* Offers & Promotions
* Product / Service Showcase
* Reviews & Testimonials
* Content Ideas
* Campaigns
* AI History

Do NOT duplicate generation engines.

Create and AI Marketing must use the same:

* generation service
* AI routing
* credit engine
* content models
* asset storage
* validation
* job system

The difference is UX:

### Create

Fast and flexible.

### AI Marketing

Guided and business-context-aware.

---

# 11. QUICK CREATE EXPERIENCE

This is one of the most important product improvements.

When a customer clicks:

> Create Content

show a beautiful visual creation interface.

Ask only the minimum required questions.

Example:

### Step 1

"What do you want to promote?"

* Product
* Service
* Offer
* Festival
* Event
* Brand
* Hiring
* Educational topic
* Something else

### Step 2

"Where will you publish?"

* Instagram
* Facebook
* LinkedIn
* TikTok
* X
* Pinterest
* Google Business
* Multiple platforms

### Step 3

"Choose content type"

* Post
* Carousel
* Reel
* Story
* Video
* Ad

### Step 4

"Choose style"

* Professional
* Modern
* Premium
* Minimal
* Bold
* Festive
* Playful
* Luxury
* Local Business
* Custom Brand Style

### Step 5

AI generates the content.

Do not force the user through unnecessary forms.

---

# 12. ONE-CLICK CONTENT CREATION

Add a powerful:

## Create My Content

workflow.

Example:

Customer selects:

> Product Promotion

Selects product:

> Premium Coffee

Selects:

> Instagram + Facebook

Clicks:

> Generate

System automatically creates:

* headline
* caption
* CTA
* hashtags
* image
* alternate image
* platform-specific copy
* suggested posting time
* accessibility text
* content metadata

Display everything in a polished preview.

---

# 13. CONTENT GENERATION

Reuse:

`Campaign → ContentItem → PlatformVariant`

Do NOT create a second content system.

Every generated piece should support:

* caption
* headline
* CTA
* hashtags
* media
* platform
* status
* schedule
* approval state
* campaign
* analytics reference

---

# 14. AI CONTENT QUALITY

AI output must be business-aware.

Use:

* Brand Brain
* business description
* target audience
* products
* services
* offers
* location
* brand voice
* brand colors
* logo
* visual style
* previous approved content
* campaign context

Do not generate generic content when sufficient business information exists.

---

# 15. AI IMAGE GENERATION

Image generation is a core feature.

Do NOT create fake image previews.

Use real configured image-generation providers through the existing provider abstraction.

The user should see:

1. Generating
2. Preview
3. Regenerate
4. Edit
5. Save
6. Use in post
7. Create variation

Support:

* square
* portrait
* landscape
* story/reel dimensions
* platform-specific aspect ratios

Automatically select suitable dimensions based on destination.

---

# 16. IMAGE CREATION EXPERIENCE

Create a premium visual editor.

Allow:

* prompt/instruction
* style
* aspect ratio
* brand colors
* logo
* product image
* background
* text overlay
* CTA
* image variation

Example:

> Create a premium Diwali promotion for my restaurant using my brand colors and logo.

The system should generate multiple usable variations.

Show:

### Variation 1

### Variation 2

### Variation 3

User can select one.

---

# 17. BRAND-AWARE IMAGE GENERATION

If a brand has:

* logo
* colors
* fonts
* brand style
* product images

automatically use them when appropriate.

Add:

> Use My Brand

toggle.

Default it ON when sufficient brand information exists.

---

# 18. IMAGE EDITING

Where supported, allow:

* regenerate background
* remove background
* replace background
* resize
* crop
* add logo
* change text
* create variations
* improve composition
* change style
* create platform-specific versions

Do not expose provider/model information.

---

# 19. REELS AND VIDEO

Provide simple creation.

User chooses:

* topic/product
* style
* duration
* platform

System creates:

* hook
* script
* scenes
* captions
* CTA
* voiceover if configured
* visual plan
* music/audio configuration where supported

Provide:

> Generate Reel

and show progress.

Use background jobs for long-running generation.

---

# 20. CONTENT REPURPOSING

Add:

## Repurpose Content

Customer can take one existing content item and generate:

* Instagram version
* LinkedIn version
* Facebook version
* X version
* Google Business version
* Reel script
* Carousel
* Story
* short caption
* long caption

Do not simply duplicate text.

Adapt content to platform conventions.

---

# 21. CONTENT IDEAS ENGINE

Create a dedicated Content Ideas module.

Generate ideas based on:

* business
* industry
* products
* services
* offers
* season
* festivals
* location
* audience
* previous content
* performance

Categories:

* Educational
* Promotional
* Engagement
* Behind the Scenes
* Testimonials
* Product
* Offer
* Festival
* Local
* Trending
* Community
* FAQ

Each idea should have:

* title
* concept
* suggested format
* hook
* CTA
* suggested platform

Button:

> Create Content From This Idea

---

# 22. FESTIVAL CONTENT

Support relevant regional/global events and festivals.

Examples:

* Diwali
* Holi
* Navratri
* Eid
* Christmas
* New Year
* Independence Day
* Republic Day
* local events

Do not hardcode only a few festivals.

Build a configurable event/calendar system.

Generate:

* creative
* caption
* CTA
* hashtags
* platform variants

Allow businesses to disable irrelevant events.

---

# 23. REVIEWS & TESTIMONIALS

Create a dedicated module.

Allow customers to:

* add testimonial
* import testimonial where supported
* select review
* generate social creative
* create caption
* create testimonial carousel
* create quote graphic

Never fabricate customer reviews.

---

# 24. PRODUCTS / SERVICES / OFFERS

Create proper CRUD.

### Products

* name
* description
* price
* image
* category
* benefits
* CTA
* status

### Services

* name
* description
* price/range
* benefits
* category
* CTA
* status

### Offers

* title
* description
* discount
* validity
* terms
* CTA
* status

These records must be reused by:

* AI generation
* content creation
* campaigns
* business profile
* analytics
* content ideas

No duplicate product/service/offer data stores.

---

# 25. CONTENT CALENDAR

Provide a visual calendar.

Views:

* month
* week
* day
* list

Show:

* drafts
* review
* approved
* scheduled
* published
* failed

Actions:

* drag/drop scheduling
* edit
* duplicate
* approve
* reschedule
* publish
* regenerate

---

# 26. APPROVAL WORKFLOW

Statuses:

* Draft
* Generating
* Review
* Approved
* Scheduled
* Publishing
* Published
* Failed
* Archived

Dashboard must show real pending approval items.

Show:

> Needs Your Attention

Maximum 5 items.

Sort:

> oldest pending review first

Each item links directly to its approval/edit screen.

---

# 27. FAILED CONTENT

Failed content must be real.

Provide:

* failure reason
* retry
* regenerate
* edit
* archive

Do not silently convert failed content into successful content.

---

# 28. ARCHIVED CONTENT

Archived content must actually be stored with archived status.

The Archived tab must query real archived records.

Failed tab must query real failed records.

Do not display empty fake placeholders.

---

# 29. CONTENT THUMBNAILS

Every image/product content row should display a real persisted asset.

Use:

* object storage
* persisted asset reference
* secure presigned URL where appropriate

Do not use:

> Media

as a substitute for a missing implementation.

If the asset is missing:

* show honest missing-media state
* provide retry/replacement action

---

# 30. AI HISTORY

Create:

`AI History`

Customer-facing history of AI activity.

Show:

* timestamp
* feature
* content type
* status
* credits charged
* resulting content

Do NOT expose:

* provider
* model
* API key
* token count
* raw prompt
* internal cost
* internal routing

Use:

`AIGenerationRecord`

and:

`CreditTransaction`

Do not create a duplicate generation log.

Add:

* pagination
* filtering
* date filtering
* status filtering
* workspace isolation
* database indexes

---

# 31. CREDITS

Central credit engine.

Every AI operation should consistently record:

* workspace
* operation
* credits charged
* status
* reference
* timestamp

Prevent:

* double charging
* charging failed operations incorrectly
* negative balance
* bypassing credit limits

Support configurable operation costs.

Example:

* caption
* image
* carousel
* reel
* video
* bulk generation

Do not hardcode provider/model pricing in customer UI.

---

# 32. DASHBOARD

Dashboard must contain real server-derived data.

Include:

### Overview

* credits remaining
* content created
* scheduled content
* published content
* connected accounts
* pending approvals

### Credit usage

Create a small attractive trend chart based on:

`CreditTransaction`

Do not fabricate statistics.

### Needs Your Attention

Show up to 5 real REVIEW items.

### Connected Accounts

If no accounts are connected:

> Connect your social accounts to publish automatically.

Link to:

`Social Accounts`

Do not create another Connect implementation.

### Recent Activity

Use real audit/activity records.

Approval and schedule changes must generate activity records.

---

# 33. AUDIT LOGGING

Audit important customer actions:

* login
* logout
* content creation
* generation
* approval
* rejection
* scheduling
* rescheduling
* publishing
* social connection
* disconnection
* brand changes
* product changes
* service changes
* offer changes
* subscription changes

Audit logs must be workspace scoped.

Do not expose sensitive information.

---

# 34. SMART CONTENT ASSISTANT

Add a lightweight AI assistant inside the customer dashboard.

Examples:

> Create a weekend offer post.

> Give me 5 Instagram ideas for my restaurant.

> Turn this product into a carousel.

> Create a Diwali campaign.

> Repurpose this post for LinkedIn.

> Create a Reel from this post.

The assistant should execute existing application capabilities instead of creating a separate parallel generation system.

---

# 35. SMART MONTHLY CONTENT PLAN

Add:

## Create My Month

The system analyzes:

* business
* products
* services
* offers
* festivals
* target audience
* preferred platforms
* posting frequency

Then proposes:

* weekly themes
* content ideas
* posts
* promotional content
* educational content
* engagement content
* festival content
* reels
* offers

Customer reviews the plan before generation/publishing.

Do NOT automatically publish without approval unless explicitly enabled by the customer.

---

# 36. AUTOMATION

Provide optional automation.

Examples:

### Weekly Content

Every Monday:

> Generate this week's content.

### Monthly Plan

> Generate next month's content plan.

### Offer Campaign

> When an offer becomes active, create promotional content.

### Review Automation

> Generate testimonial creatives from approved reviews.

### Content Repurposing

> Repurpose approved content across connected platforms.

Automation must respect:

* credits
* approval settings
* connected accounts
* business context
* platform capabilities

---

# 37. SOCIAL PUBLISHING

Support platform-specific publishing where APIs and permissions allow.

Never pretend publishing succeeded.

Statuses:

* Queued
* Publishing
* Published
* Failed
* Requires Reconnection
* Permission Error

Capture provider errors internally.

Show customers a clean actionable message.

Example:

> Instagram publishing requires reconnecting your account.

Do not show raw OAuth/API errors.

---

# 38. ANALYTICS

Customer analytics should eventually include:

* posts published
* engagement
* reach
* impressions
* clicks
* top content
* platform comparison
* best posting times
* content type performance
* campaign performance

Use actual connected-platform data.

Clearly distinguish:

* platform-reported metrics
* calculated metrics
* unavailable metrics

Never fabricate analytics.

---

# 39. BRAND BRAIN

Brand Brain should become the single source of truth.

Store:

* business identity
* description
* industry
* audience
* location
* tone
* brand voice
* colors
* fonts
* logo
* visual style
* products
* services
* offers
* social accounts
* website information

Add:

## Brand Completeness

Example:

> Your Brand Brain is 82% complete.

Show missing information that would improve AI output.

---

# 40. WEBSITE / INSTAGRAM ANALYZER

Allow customer to provide:

* website URL
* Instagram URL where supported

Analyze available information and suggest:

* business description
* products
* services
* audience
* tone
* content themes
* brand colors
* content opportunities

Never silently overwrite customer-entered data.

Show:

> Review & Apply

before saving extracted information.

---

# 41. BRAND ASSETS

Provide:

* logo
* alternate logo
* product images
* team images
* background images
* brand photos
* campaign assets

Support:

* upload
* preview
* delete
* organize
* reuse

Use these assets automatically in relevant content generation.

---

# 42. ADMIN APPLICATION

Admin should have a clean, professional dashboard.

Recommended structure:

## Dashboard

* Overview
* Revenue
* Customers
* Usage
* AI generation
* System health

## Customers

* Users
* Workspaces
* Subscriptions
* Usage
* Activity
* Support

## Plans & Billing

* Plans
* Pricing
* Credits
* Features
* Discounts
* Subscriptions
* Transactions

## AI Platform

* Providers
* Models
* Routing
* Fallback
* Health
* Cost configuration
* Generation monitoring

## Content

* Templates
* Prompt library
* Prompt versions
* Content categories
* Moderation
* Marketplace

## Automation

* Jobs
* Queues
* Schedules
* Failures
* Retry

## Design

* Website
* Themes
* Fonts
* Colors
* Typography
* Components
* Landing sections

## System

* Audit logs
* Notifications
* Feature flags
* Security
* Health
* Configuration

---

# 43. ADMIN DESIGN STUDIO

Admin should be able to manage customer-facing website design.

Support:

* typography
* fonts
* colors
* spacing
* border radius
* buttons
* cards
* navigation
* hero section
* pricing
* FAQ
* footer
* themes
* responsive layouts

Workflow:

`Draft → Preview → Publish → Rollback`

Never allow an unfinished draft to accidentally become production.

---

# 44. LANDING PAGE

Create a premium SaaS landing page.

Sections:

1. Hero
2. Product value proposition
3. AI content creation demo
4. Feature overview
5. How it works
6. Content examples
7. Platform integrations
8. Brand Brain
9. AI image generation
10. Content calendar
11. Automation
12. Pricing
13. FAQ
14. Testimonials where real data exists
15. Book Demo
16. Contact Us
17. About Us
18. Footer / Quick Links
19. Login
20. Signup

The landing page should communicate:

> Create better social media content without spending hours doing it manually.

Do not use fake testimonials, fake statistics, fake customer counts, or fabricated performance numbers.

---

# 45. VISUAL DESIGN DIRECTION

Use a premium modern SaaS design.

Reference the provided design inspirations for:

* visual hierarchy
* whitespace
* typography
* motion
* dashboards
* cards
* navigation
* interaction patterns

Do NOT copy designs directly.

Customer app:

* polished
* visual
* fast
* minimal
* content-focused

Admin:

* dense but organized
* operational
* data-focused
* powerful

Use:

* Next.js
* TypeScript
* Tailwind
* shadcn/ui
* Framer Motion where appropriate
* responsive design
* accessible components

---

# 46. CREATION UI SHOULD BE VISUAL

Do not make content creation look like an ordinary CRUD form.

Prefer:

* visual cards
* content previews
* image previews
* template selection
* drag/drop
* side-by-side editing
* inline editing
* platform previews
* quick actions

Example:

User selects:

> Instagram Post

Then sees:

[Visual Template]

[Generated Image]

[Caption]

[CTA]

[Hashtags]

[Brand Preview]

Buttons:

* Regenerate
* Edit
* Change Image
* Change Style
* Create Variation
* Schedule
* Save Draft
* Submit for Review

---

# 47. TEMPLATE SYSTEM

Create reusable templates.

Categories:

* promotions
* products
* services
* festivals
* restaurants
* retail
* real estate
* healthcare
* education
* professional services
* hiring
* events
* testimonials

Templates should support:

* image
* text
* logo
* colors
* typography
* CTA

Admin can manage templates.

Customers can select templates without seeing internal provider information.

---

# 48. AI ROUTING

AI routing remains configuration-driven.

Never hardcode:

```text
if feature === ...
use provider X
```

Use a provider abstraction.

Support where configured:

* OpenAI
* Anthropic
* Gemini
* Hugging Face
* Replicate
* Groq
* Together
* Runware
* Kie
* custom providers

Provider availability must not be exposed to customers.

Use:

* primary provider
* fallback provider
* health checks
* timeout
* retry
* cost configuration

---

# 49. BACKGROUND JOBS

Use Redis + BullMQ for long-running operations.

Examples:

* image generation
* video generation
* bulk content
* monthly content generation
* publishing
* analytics synchronization
* website analysis

Provide:

* retry
* timeout
* failure handling
* idempotency
* job status
* dead-letter/error handling where appropriate

Never create duplicate jobs because of browser refreshes.

---

# 50. DATABASE

Use:

* PostgreSQL
* Prisma

Formal migrations only.

Never use:

```bash
prisma db push
```

for production schema changes.

Run:

```bash
npx prisma validate
npx prisma migrate status
```

Ensure indexes exist for:

* workspace
* AI history
* content
* status
* createdAt
* scheduledAt
* social accounts
* credit transactions
* audit logs

---

# 51. TENANT ISOLATION

Every new query MUST include workspace/tenant authorization.

Test:

* AI history isolation
* products isolation
* services isolation
* offers isolation
* dashboard isolation
* content isolation
* credits isolation
* audit log isolation

Cross-workspace access must fail.

---

# 52. NO DEMO / MOCK PRODUCTION FUNCTIONALITY

Strict rule.

Remove:

* fake statistics
* fake customer counts
* fake analytics
* fake social accounts
* fake generated images
* fake publishing success
* fake reviews
* fake testimonials
* fake dashboard metrics
* fake products
* fake businesses

Do not seed fake business data into production.

Test fixtures are allowed only in isolated test environments.

---

# 53. ERROR HANDLING

Never hide errors simply to make the UI look successful.

For customers:

Show:

* what failed
* why it failed in understandable terms
* what action they can take

For admins:

Show detailed diagnostic information where authorized.

Log technical errors securely.

Never expose secrets.

---

# 54. "2 ISSUES" / ERROR OVERLAY

Investigate any issue counter or development overlay.

Determine whether it is:

* real application error
* hydration issue
* console error
* accessibility warning
* runtime exception
* development-only tooling

Fix the root cause.

Do not simply hide the indicator.

Verify production:

```bash
npm run build:web
npm run start:web
```

Confirm the production application does not display development-only error indicators.

---

# 55. AUTH DIAGNOSTIC REQUIREMENT

Run the equivalent of:

```bash
npx tsx scripts/diagnose-generation.mts
```

for authentication.

Also run:

```bash
scripts/probe-auth-pages.ps1
scripts/probe-social-signin.ps1
```

If available, run:

```bash
scripts/probe-oauth-redirect.ps1
```

Use placeholder/test credentials only as instructed by:

`SOCIAL_SIGNIN_SETUP.md`

Inspect:

* login page
* signup page
* Google login
* Facebook login
* Microsoft login
* callback
* redirect
* state
* nonce
* PKCE
* session
* logout
* protected routes

Report exact PASS/FAIL/BLOCKED status.

---

# 56. AUTH ENVIRONMENT CHECK

Check actual target environment variables.

At minimum:

```env
AUTH_SECRET=

AUTH_GOOGLE_CLIENT_ID=
AUTH_GOOGLE_CLIENT_SECRET=

AUTH_FACEBOOK_CLIENT_ID=
AUTH_FACEBOOK_CLIENT_SECRET=

AUTH_MICROSOFT_CLIENT_ID=
AUTH_MICROSOFT_CLIENT_SECRET=
```

Also verify:

* application base URL
* callback URL
* production URL
* OAuth redirect URL

Do not print secret values in reports.

Only report:

* configured
* missing
* invalid
* not verified

---

# 57. GOOGLE AUTH ACCEPTANCE TEST

Google login is VERIFIED only when this complete flow succeeds:

1. Customer opens login.
2. Clicks Google.
3. Redirects to Google.
4. Authenticates.
5. Google redirects to correct callback.
6. State/nonce/PKCE validation succeeds.
7. User session is created.
8. User reaches customer dashboard.
9. Workspace is created/selected correctly.
10. Refresh keeps session.
11. Logout works.
12. Login again works.
13. Existing user does not create duplicate account.
14. Customer cannot access admin.
15. No provider secrets appear in browser/network response.

---

# 58. EMAIL AUTH ACCEPTANCE TEST

Verify:

1. Signup
2. Validation
3. Password hashing
4. Account creation
5. Login
6. Session
7. Logout
8. Wrong password
9. Duplicate email
10. Forgot password
11. Reset password
12. Protected route
13. Workspace creation
14. Customer dashboard

---

# 59. CUSTOMER E2E FLOW

Manually and through automated tests verify:

```text
Signup
↓
Login
↓
Onboarding
↓
Business Profile
↓
Brand Brain
↓
Add Product/Service/Offer
↓
Connect Social Account
↓
Create Content
↓
Generate Caption
↓
Generate Image
↓
Preview
↓
Edit
↓
Submit for Review
↓
Approve
↓
Calendar
↓
Schedule
↓
Publish
↓
Activity
```

---

# 60. GUI TESTING REQUIREMENT

Implement phase-by-phase.

After each major phase:

1. Start application.
2. Open actual browser/UI.
3. Test the feature as a customer.
4. Test relevant admin workflow.
5. Check console errors.
6. Check network errors.
7. Check responsive layout.
8. Check loading states.
9. Check empty states.
10. Check error states.
11. Check success states.

Do not claim GUI tested if only source code was inspected.

---

# 61. REQUIRED TESTING COMMANDS

Run where supported:

```bash
npx prisma validate
npx prisma migrate status
npm run typecheck
npm run build
npm run test:e2e
```

Also run relevant unit/integration tests.

If scripts do not exist, identify that clearly.

Do not claim tests passed without actual execution.

---

# 62. E2E TEST COVERAGE

Add/update tests for:

### Authentication

* signup
* email login
* Google OAuth configuration/redirect flow where testable
* protected routes
* logout

### IA

* Brand Brain is authoritative
* Business Profile is read-only summary
* no duplicate Connect buttons

### Content

* create post
* create image
* generate content
* edit
* review
* approve
* schedule

### AI History

* successful generation appears
* failed generation appears
* credit charge appears
* workspace isolation

### CRUD

* products
* services
* offers

### Dashboard

* credit trend
* needs attention
* connected account nudge
* recent activity

### Audit

* approval creates audit event
* scheduling creates audit event

### Content tabs

* active
* draft
* review
* scheduled
* published
* failed
* archived

---

# 63. PERFORMANCE

Optimize:

* dashboard queries
* content lists
* AI history pagination
* image loading
* calendar queries
* social account queries

Use:

* pagination
* indexes
* caching where appropriate
* lazy loading
* image optimization
* background jobs

Avoid unnecessary client-side data fetching.

---

# 64. MOBILE UX

Customer application must work well on:

* desktop
* laptop
* tablet
* mobile

Especially optimize:

* Create Content
* Content Preview
* Calendar
* Approval
* Social Accounts
* Dashboard

---

# 65. ACCESSIBILITY

Ensure:

* keyboard navigation
* focus states
* accessible labels
* sufficient contrast
* semantic HTML
* screen-reader-friendly controls
* modal accessibility
* form validation messages

Avoid invalid HTML nesting that causes hydration problems.

---

# 66. SECURITY

Audit:

* authentication
* authorization
* session handling
* CSRF protection where applicable
* OAuth state
* nonce
* PKCE
* secret handling
* encrypted credentials
* token storage
* input validation
* rate limiting
* API authorization
* tenant isolation
* file upload validation
* SSRF protection for URL analyzers
* webhook verification
* audit logs

Use Zod or equivalent validation.

---

# 67. SECRET / PROVIDER LEAKAGE AUDIT

Search customer-facing code for:

* provider names where inappropriate
* model names
* API keys
* access tokens
* secret values
* raw provider responses
* internal prompt data
* token counts
* provider costs

Check:

* source
* API responses
* network payloads
* browser storage
* local storage
* session payloads
* error messages
* comments visible in devtools

Customer should only see business-facing information.

---

# 68. BILLING

Support:

* plans
* subscriptions
* upgrades
* downgrades
* cancellation
* renewals
* credit allocation
* usage
* invoices
* payment status

Use configured:

* Razorpay
* Stripe

Do not expose payment provider secrets.

---

# 69. NOTIFICATIONS

Add customer notifications for:

* generation complete
* generation failed
* content ready for approval
* publishing succeeded
* publishing failed
* social account disconnected
* low credits
* scheduled content
* automation completed

Use in-app notification center.

Email notifications can be added where configured.

---

# 70. CONTENT QUALITY CHECK

Before content can be approved, optionally validate:

* caption length
* missing CTA
* missing media
* platform dimensions
* prohibited content
* missing brand identity
* broken links
* missing hashtags where appropriate

Display friendly suggestions rather than blocking unnecessarily.

---

# 71. AI CONTENT SAFETY

Implement appropriate moderation and content safeguards.

Do not generate:

* prohibited content
* deceptive claims
* fake reviews
* fabricated testimonials
* misleading business claims

The system should clearly distinguish AI-generated content from factual business information.

---

# 72. CUSTOMER PERSONALIZATION

Use business context intelligently.

Examples:

Restaurant:

> Generate a weekend dining promotion.

Salon:

> Create a festive appointment campaign.

Real estate:

> Create a property carousel.

Gym:

> Create a transformation/offer campaign.

Retail:

> Create a product launch post.

Do not build separate hardcoded generation engines for every industry.

Use structured business context + templates + configurable prompts.

---

# 73. SMART INDUSTRY STARTER EXPERIENCE

During onboarding ask:

* industry
* business name
* location
* target audience
* products/services
* preferred platforms
* posting frequency
* brand style

Then automatically configure:

* recommended content types
* suggested templates
* initial content ideas
* content calendar suggestions
* AI tone

Customer can change these later.

---

# 74. "FIRST 5 MINUTES" EXPERIENCE

Optimize the product for a new user.

After signup:

### Step 1

Tell us about your business.

### Step 2

Add/import business information.

### Step 3

Upload logo and brand assets.

### Step 4

Connect social accounts.

### Step 5

Create first post.

### Step 6

Generate image.

### Step 7

Review.

### Step 8

Schedule.

The customer should understand the product immediately.

---

# 75. EMPTY STATES

Every page needs useful empty states.

Bad:

> No data.

Good:

> You haven't created any content yet.

Button:

> Create Your First Post

Another example:

> Connect Instagram and Facebook to publish directly from SocialApp.

Every empty state should provide a relevant next action.

---

# 76. LOADING STATES

Use:

* skeletons
* progress indicators
* generation status
* optimistic UI where safe
* disabled duplicate actions

For AI generation:

Show meaningful progress:

> Understanding your brand...

> Creating your caption...

> Designing your visual...

> Preparing platform versions...

Do not pretend exact progress percentages unless measurable.

---

# 77. CONTENT PREVIEW

Provide realistic platform previews.

Examples:

* Instagram post
* Instagram story
* LinkedIn
* Facebook
* X
* Google Business

Allow switching between platforms.

Show platform-specific variants.

---

# 78. BULK CREATION

Allow customer to select multiple ideas/products/offers and generate content in bulk.

Example:

> Create 10 posts from my 5 products.

Use background jobs.

Show:

* queued
* generating
* completed
* failed

Allow retry for failed items.

---

# 79. DUPLICATE PREVENTION

Prevent duplicate content generation when the same request is accidentally submitted multiple times.

Use:

* idempotency keys
* job identifiers
* request fingerprints where appropriate

Do not double-charge credits.

---

# 80. OBSERVABILITY

Admin should have visibility into:

* failed jobs
* AI generation failures
* provider failures
* publishing failures
* OAuth failures
* webhook failures
* database errors

Customers should see only appropriate actionable messages.

---

# 81. DOCUMENTATION

Update:

* README
* environment documentation
* authentication setup
* social integration setup
* deployment instructions
* migration instructions
* testing instructions

Ensure documentation matches actual code.

If `SOCIAL_SIGNIN_SETUP.md` is stale, update it.

Never document functionality that does not actually exist.

---

# 82. IMPLEMENTATION APPROACH

Work incrementally.

Do not change everything simultaneously.

Recommended order:

## PHASE 1 — AUTH FOUNDATION

* inspect auth
* fix email auth
* fix Google
* fix Facebook
* fix Microsoft
* verify callbacks
* verify sessions
* verify protected routes
* GUI test

## PHASE 2 — CUSTOMER IA

* consolidate navigation
* Brand Brain
* Products
* Services
* Offers
* Social Accounts
* Business Profile summary
* GUI test

## PHASE 3 — QUICK CREATE

* Create Content
* caption
* image
* post
* carousel
* platform preview
* GUI test

## PHASE 4 — AI MARKETING

* guided content creation
* festivals
* offers
* product showcase
* hiring
* reviews
* content ideas
* AI history
* GUI test

## PHASE 5 — CALENDAR / APPROVAL

* review
* approve
* schedule
* reschedule
* activity
* GUI test

## PHASE 6 — SOCIAL PUBLISHING

* connect
* reconnect
* publish
* error handling
* GUI test

## PHASE 7 — AUTOMATION

* weekly content
* monthly content
* campaign automation
* bulk generation

## PHASE 8 — ADMIN

* dashboard
* customers
* plans
* credits
* AI providers
* prompts
* templates
* design
* jobs
* audit
* system health

## PHASE 9 — QA / SECURITY

* tenant isolation
* secret leakage
* E2E
* production build
* performance
* accessibility
* mobile

---

# 83. DO NOT DUPLICATE SYSTEMS

Before adding any new feature, search the repository.

Reuse existing:

* services
* models
* APIs
* providers
* content models
* storage
* credit engine
* audit system
* job system
* authentication
* workspace authorization

Do not create parallel implementations because an existing implementation is inconvenient.

---

# 84. DECISION: CREATE VS AI MARKETING

Keep both only if they serve clearly different UX purposes.

Recommended:

### Create

Fast universal creation tool.

### AI Marketing

Guided business-aware marketing workflows.

Both MUST use the same underlying services.

If the current architecture makes this unnecessarily duplicated, refactor toward shared services rather than maintaining two generation engines.

---

# 85. DESIGN QUALITY CHECKLIST

Every major customer screen must answer:

* Is the primary action obvious?
* Is there unnecessary information?
* Is the page visually attractive?
* Can the user complete the task quickly?
* Does it work on mobile?
* Are loading states good?
* Are errors understandable?
* Are empty states useful?
* Does it use real data?
* Is there duplicated functionality elsewhere?
* Does it expose internal technical information?
* Does it preserve brand consistency?

---

# 86. REQUIRED FINAL REPORT

After implementation/testing, report exactly:

## VERIFIED

List only items actually tested successfully.

## PARTIAL

List items partially implemented or partially tested.

## NOT VERIFIED

List items that were implemented/changed but not actually verified.

## BLOCKED

List configuration/environment/provider issues.

For authentication explicitly report:

* Google Auth: PASS / FAIL / BLOCKED
* Facebook Auth: PASS / FAIL / BLOCKED
* Microsoft Auth: PASS / FAIL / BLOCKED
* Email Auth: PASS / FAIL / BLOCKED

Do not claim PASS without actual verification.

## DECISION NEEDED

List architectural decisions that genuinely require confirmation.

## FILES CHANGED

For every changed file:

```text
path/to/file
Reason: ...
```

## TESTS EXECUTED

Include exact commands.

## TEST RESULTS

Include PASS/FAIL for every command.

## GUI TEST RESULTS

List the actual user journeys tested.

## SECURITY TEST RESULTS

Include:

* tenant isolation
* auth protection
* admin separation
* provider secret leakage
* token leakage

## REMAINING WORK

List only real remaining work.

---

# 87. FINAL ACCEPTANCE CRITERIA

The implementation is NOT considered complete until:

* Google login works end-to-end
* email login works
* configured social login providers work
* OAuth callback works
* sessions work
* logout works
* customer/admin separation works
* Brand Brain is authoritative
* Products CRUD works
* Services CRUD works
* Offers CRUD works
* social connections use one implementation
* Business Profile has no duplicate OAuth
* Create works
* AI Marketing works
* caption generation works
* image generation works
* image assets persist correctly
* platform previews work
* AI History works
* credits work
* credit trend uses real data
* Needs Your Attention uses real review records
* audit logs work
* Failed content works
* Archived content works
* thumbnails use real persisted assets
* calendar works
* approval works
* scheduling works
* publishing works where configured
* background jobs work
* tenant isolation is tested
* no provider/model/token/API-key leakage exists
* no fake production data exists
* no fake success states exist
* production build succeeds
* typecheck succeeds
* Prisma validation succeeds
* migration status is clean/understood
* E2E tests pass
* mobile UI works
* accessibility issues are addressed
* customer GUI journeys are tested
* admin GUI journeys are tested
* documentation matches implementation

---

# 88. IMPORTANT EXECUTION RULE

Do not say:

> "Implemented"

unless the code actually contains the implementation.

Do not say:

> "Tested"

unless the test actually ran.

Do not say:

> "Google Auth works"

unless the authentication flow was actually verified.

Do not use fabricated seed data as evidence of production functionality.

Do not hide failures.

If something cannot be verified because credentials, provider configuration, external API access, or environment setup is missing, report:

`BLOCKED`

and provide the exact configuration/action required.

---

# 89. PRODUCT NORTH STAR

The final product should feel like:

> "Tell SocialApp what you want to promote, and it handles the hard work."

A customer should be able to go from:

**Idea → Attractive Content → Review → Schedule → Publish**

with minimal effort.

The system should automatically handle:

* business context
* brand consistency
* copy
* visual creation
* platform adaptation
* hashtags
* CTA
* scheduling
* publishing
* content history
* credit accounting
* automation

while keeping the customer experience simple, attractive, trustworthy, and professional.

Do not optimize for the number of screens.

Optimize for:

**successful content creation and publishing with the fewest reasonable steps.**

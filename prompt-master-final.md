You are working on an existing production-style SaaS application called SocialApp.

IMPORTANT:
This is NOT a request to rebuild the application.

I already have a working Customer Web App and Admin Panel.

Your job is to first understand the existing architecture and then extend it safely.

The goal is to evolve SocialApp into a:

MULTI-TENANT, BUSINESS-AWARE, PLAN-AWARE AI MARKETING SAAS PLATFORM.

============================================================
CRITICAL RULE — READ THIS FIRST
============================================================

DO NOT start modifying code immediately.

FIRST inspect the existing project completely.

Understand:

- frontend architecture
- backend architecture
- database/schema
- authentication
- authorization
- users
- workspaces
- businesses
- billing
- plans
- credits
- AI providers
- AI routing
- API management
- prompts
- templates
- content
- calendar
- social accounts
- background jobs
- analytics
- audit logs
- feature flags
- settings
- existing Admin Panel
- existing Customer Web App

Identify what already exists.

Reuse existing systems wherever possible.

DO NOT create duplicate systems.

DO NOT replace working systems unnecessarily.

DO NOT break current functionality.

Before making major changes:

1. Audit the existing architecture.
2. Explain what already exists.
3. Identify reusable components.
4. Identify missing functionality.
5. Propose database/schema changes.
6. Propose service/API changes.
7. Propose UI changes.
8. Explain migration risks.
9. Then implement incrementally.

============================================================
PRODUCT VISION
============================================================

SocialApp should become a business-aware AI marketing platform.

A customer should be able to register a business such as:

- Pizza restaurant
- Shoe store
- Clothing store
- Salon
- Gym
- Real estate agency
- Electronics store
- Coaching business
- Restaurant
- Freelancer
- Local service business
- E-commerce business
- Professional service
- Any other business

The system must NOT be hardcoded around any specific business.

"ApnaPizza" or a shoe shop are only examples.

The system must dynamically understand each customer's business.

The customer provides business information once.

That information becomes the reusable Business Context for AI generation.

============================================================
MOST IMPORTANT ARCHITECTURAL PRINCIPLE
============================================================

DO NOT build the system like this:

Starter → Model A
Pro → Model B
Premium → Model C

Instead build the system like this:

PLAN
 ↓
ENTITLEMENTS
 ↓
QUALITY TIER
 ↓
ROUTING POLICY
 ↓
AI MODEL
 ↓
AI PROVIDER

Example:

Starter
 ↓
Allowed image generation
 ↓
Economy quality tier
 ↓
Starter image routing policy
 ↓
Currently assigned image model
 ↓
Currently assigned provider

Pro
 ↓
Allowed image generation
 ↓
Standard quality tier
 ↓
Pro image routing policy
 ↓
Currently assigned image model
 ↓
Currently assigned provider

Premium
 ↓
Allowed image generation
 ↓
Premium quality tier
 ↓
Premium image routing policy
 ↓
Currently assigned image model
 ↓
Currently assigned provider

IMPORTANT:

The plan must NOT directly depend on a specific model.

For example:

DO NOT hardcode:

if plan == "premium":
    use FLUX.2-pro

Instead:

premium
→ premium image quality tier
→ premium routing policy
→ currently active model
→ provider

This means I can replace the underlying model later without changing customer plans.

============================================================
WHY THIS ARCHITECTURE IS REQUIRED
============================================================

The AI provider/model landscape changes frequently.

For example:

Today:

Premium Image Tier
→ Model A
→ Azure

Tomorrow:

Premium Image Tier
→ Model B
→ another provider

Customers should not notice the internal change.

Therefore:

PLAN = BUSINESS OFFER

QUALITY TIER = EXPERIENCE LEVEL

ROUTING POLICY = DECISION LOGIC

MODEL = IMPLEMENTATION

PROVIDER = INFRASTRUCTURE

Keep these concepts completely separate.

============================================================
PHASE 1 — ADMIN PANEL
============================================================

The first phase is ONLY about building a powerful Admin Control Plane.

The Admin Panel should allow me to manage:

- customers
- workspaces
- businesses
- plans
- entitlements
- quality tiers
- routing policies
- AI providers
- AI models
- API credentials
- AI costs
- credits
- usage
- billing
- subscriptions
- feature access
- customer-specific overrides
- prompts
- templates
- content configuration
- system health
- background jobs
- analytics
- audit logs
- security
- platform configuration

============================================================
EXISTING ADMIN SIDEBAR
============================================================

My current Admin Panel already has:

Operations
  Overview
  Users & workspaces
  Content oversight
  Background jobs
  Platform analytics
  Audit log

AI Platform
  AI providers
  AI routing
  Prompt management
  Content templates
  System health
  API management

Commercial
  Plans & billing
  Usage & cost
  Credits

Growth
  Contact requests
  Testimonials

Platform
  Design & branding
  Feature flags
  System configuration
  Security settings
  Administrators

IMPORTANT:

The existing PLATFORM section is already good.

DO NOT change the Platform sidebar section.

DO NOT rename it.

DO NOT reorganize it.

DO NOT remove it.

DO NOT redesign its submenu.

Keep:

Platform
  Design & branding
  Feature flags
  System configuration
  Security settings
  Administrators

exactly as the existing application currently presents it.

You may improve backend functionality only when necessary.

============================================================
ADMIN SIDEBAR EXTENSION
============================================================

Do not create unnecessary new top-level menu sections.

Use the existing structure wherever possible.

Improve the existing:

Operations
AI Platform
Commercial
Growth

sections.

If additional navigation is genuinely required, propose it first.

Do not change the Platform section.

============================================================
1. CUSTOMER / WORKSPACE MANAGEMENT
============================================================

Improve:

Operations → Users & workspaces

Admin should be able to see:

Customer
Workspace
Business
Plan
Subscription
Billing status
Credits
Usage
AI usage
Content count
Scheduled posts
Connected social accounts
Last activity
Account status
Created date

Admin actions:

View
Edit
Suspend
Reactivate
Change plan
Add credits
Remove credits
View usage
View AI configuration
View business profile
View content
View billing
View payments
View subscription
View connected accounts
View audit activity

All actions must respect authorization.

============================================================
2. CUSTOMER 360 VIEW
============================================================

Create a complete customer/workspace detail view.

Tabs/sections:

Overview
Business
Users
Plan
Subscription
Entitlements
AI Configuration
AI Usage
Credits
Content
Calendar
Social Accounts
Payments
Activity
Audit

Admin should be able to understand the complete state of a customer without navigating through many unrelated screens.

============================================================
3. BUSINESS PROFILE
============================================================

Every customer/workspace should have a Business Profile.

The business profile must be generic.

DO NOT hardcode pizza, shoes, restaurants, etc.

Possible fields:

Business name
Business type
Business category
Business description
Location
City
Region
Country
Website
Phone
Email
Products
Services
Target audience
Customer segments
Brand voice
Brand personality
Tagline
Unique selling points
Business goals
Preferred language
Preferred content language
Logo
Brand colors
Fonts if applicable
Social links
Contact information

Required fields should be minimal.

Recommended fields should improve output.

Optional fields must remain optional.

The system should work even when some information is missing.

============================================================
4. BUSINESS PROFILE COMPLETENESS
============================================================

Calculate a business profile completeness score.

Example:

60% complete

Missing:

Logo
Target audience
Brand voice

Do not prevent usage unless truly necessary.

Explain why completing the missing information would improve AI results.

============================================================
5. BUSINESS CONTEXT ENGINE
============================================================

Create a reusable Business Context service.

Every AI marketing feature should be able to request relevant business context.

BusinessContext should dynamically combine:

Business Profile
Brand
Products
Services
Audience
Location
Business goals
Platform
Campaign
Feature-specific information

Example:

Create Social Post

→ Business Context
→ Feature Context
→ Platform Context
→ Campaign Context
→ AI generation

Do NOT duplicate business information into every feature.

============================================================
6. PLAN MANAGEMENT
============================================================

Improve:

Commercial → Plans & billing

Plans must be database/configuration driven.

DO NOT hardcode:

Starter
Pro
Premium

into application logic.

These are examples of plans.

The system should allow an admin to create future plans.

Each plan can have:

Name
Description
Price
Currency
Billing interval
Trial
Status
Credits
Seats
Workspaces
Brands
Storage
Feature access
Generation limits
Automation limits
Social account limits
Quality tiers
Usage limits

============================================================
7. ENTITLEMENT SYSTEM
============================================================

Create a centralized entitlement system.

Entitlements determine what a customer is allowed to use.

Examples:

ai.text_generation
ai.image_generation
ai.video_generation
ai.social_post
ai.festival_campaign
ai.hiring
ai.offer_generation
ai.product_showcase
ai.content_ideas
ai.campaign_planner
ai.review_generation
ai.advanced_image_generation
ai.reference_images
ai.automation
ai.bulk_generation
social.instagram
social.facebook
social.linkedin

Each entitlement should support:

enabled
limit
period
configuration
priority if necessary

Example:

Starter:

image_generation
enabled = true
monthly_limit = configurable

Pro:

image_generation
enabled = true
monthly_limit = configurable

Premium:

image_generation
enabled = true
monthly_limit = configurable

These values must be managed from Admin.

============================================================
8. QUALITY TIERS
============================================================

Create a separate AI Quality Tier system.

Possible default tiers:

Economy
Standard
Premium
Specialized

These are NOT plans.

They are AI capability levels.

Example:

Economy:

Low-cost
Fast
Suitable for basic generation

Standard:

Balanced quality/cost

Premium:

Higher quality
More expensive

Specialized:

Specific use cases

Admin must be able to configure these.

Each quality tier may have separate routing policies for:

Text
Image
Video
Audio
Embeddings
Other future AI capabilities

============================================================
9. AI ROUTING POLICY
============================================================

Improve:

AI Platform → AI routing

This is the core AI control system.

A Routing Policy should define:

Capability
Quality tier
Preferred provider
Preferred model
Fallback provider
Fallback model
Priority
Availability
Cost rules
Region if applicable
Rate limits
Status

Example:

Capability:
Image Generation

Quality Tier:
Premium

Primary:
Provider A
Model X

Fallback:
Provider B
Model Y

Do not hardcode these relationships.

Admin must be able to change them.

============================================================
10. ROUTING HIERARCHY
============================================================

Routing must follow this order:

1. Customer-specific override
2. Workspace-specific override
3. Plan entitlement / assigned quality tier
4. Quality-tier routing policy
5. Global routing policy
6. Fallback policy
7. Graceful failure

Example:

Customer A

Plan:
Pro

Normal route:

Pro
→ Standard image tier
→ Standard image routing
→ Model B
→ Provider X

But Admin can temporarily configure:

Customer A
→ Premium image tier

Then Customer A uses the premium route.

This should NOT change the customer's plan.

============================================================
11. CUSTOMER-SPECIFIC AI OVERRIDES
============================================================

Admin should have:

Customer → AI Configuration

Admin can see:

Plan
Entitlements
Quality tiers
Current routes
Models
Providers
Limits
Usage
Credits

Admin can override:

Quality tier
Model
Provider
Feature access
Limits
Fallback
Beta features

Use cases:

Enterprise customer
Beta testing
Support
Special contracts
Model testing
Temporary promotion

Every override must be logged.

============================================================
12. AI PROVIDER MANAGEMENT
============================================================

Improve:

AI Platform → AI Providers

Provider record should include:

Name
Type
Endpoint
Environment
Capabilities
Status
Health
Rate limits
Cost configuration
Credential reference
Default status

Providers may include:

Azure
OpenAI
Hugging Face
Other future providers

DO NOT hardcode these providers.

The system must allow adding new providers.

============================================================
13. API MANAGEMENT
============================================================

Improve:

AI Platform → API Management

This should be the technical control center.

Admin should be able to manage:

Provider endpoints
API credentials
API versions
Deployment names
Models
Regions
Rate limits
Timeouts
Retry policies
Fallbacks
Health status

IMPORTANT SECURITY RULE:

API keys and secrets must NEVER be exposed to:

Customer frontend
Browser
Client-side JavaScript
Customer API responses
Logs
URLs
localStorage

Credentials must remain server-side and secure.

============================================================
14. AI MODEL CATALOG
============================================================

Create a centralized model catalog.

Model record:

Provider
Model name
Model ID
Capability
Quality tier
Status
Cost tier
Input type
Output type
Supported parameters
Max resolution where applicable
Reference-image support
Region/deployment
Availability
Fallback eligibility

Example:

Provider:
Azure

Model:
FLUX.2-pro

Capability:
Image generation

Quality:
Premium

But DO NOT hardcode FLUX.2-pro.

It is only an example.

The system must support any future model.

============================================================
15. MODEL CAPABILITY MATRIX
============================================================

Admin should be able to understand:

Which model supports what.

Example:

Model A
Text
Image

Model B
Image
Image-to-image

Model C
Text

Model D
Video

Use this capability matrix when selecting routes.

Do not allow an invalid model/capability combination.

============================================================
16. MODEL QUALITY/COST CLASSIFICATION
============================================================

Each model can have:

Quality score/configuration
Speed classification
Cost tier
Reliability status

Example:

Economy
Standard
Premium

Do NOT automatically assume quality based solely on model name.

Admin controls the classification.

============================================================
17. AI COST MANAGEMENT
============================================================

Improve:

Commercial → Usage & cost

Track:

Provider
Model
Capability
Customer
Workspace
Plan
Generation
Usage
Estimated provider cost
Actual provider cost if available
Credits consumed
Timestamp

Separate:

PROVIDER COST

from

CUSTOMER CREDITS

They are NOT the same thing.

============================================================
18. CREDIT LEDGER
============================================================

Credits must use a proper ledger.

Track:

Credit grant
Credit consumption
Credit refund
Credit expiration
Promotional credit
Manual adjustment
Plan allocation

Every transaction should contain:

Workspace
Amount
Type
Reason
Feature
Generation ID
Created by
Timestamp

Never simply modify a balance without recording the transaction.

============================================================
19. CREDIT ECONOMICS
============================================================

Do not assume:

1 credit = ₹1

Credits are an internal consumption unit.

Admin should be able to configure:

Plan credits
Feature credit cost
Generation credit cost
Promotional credits

Example:

Text generation = configurable credits

Image generation = configurable credits

Premium image generation = configurable higher credits

Again:

DO NOT hardcode these values.

============================================================
20. PLAN → QUALITY → ROUTING EXAMPLE
============================================================

The architecture should support:

STARTER

Plan
↓
Entitlements
↓
Economy text
Economy image
↓
Routing policies
↓
Assigned models
↓
Assigned providers


PRO

Plan
↓
Entitlements
↓
Standard text
Standard image
Advanced features
↓
Routing policies
↓
Assigned models
↓
Assigned providers


PREMIUM

Plan
↓
Entitlements
↓
Premium text
Premium image
Premium features
Advanced automation
↓
Routing policies
↓
Assigned models
↓
Assigned providers

IMPORTANT:

If tomorrow I change:

Premium Image Tier

from:

Model A

to:

Model B

I should NOT need to modify the Premium plan.

This is a critical architectural requirement.

============================================================
21. FALLBACK SYSTEM
============================================================

Every important AI route should support fallback.

Example:

Primary:

Azure
Model A

Fallback:

Provider B
Model C

If the primary provider fails:

Try fallback according to configured rules.

Track:

Failure
Fallback attempt
Fallback success/failure
Latency
Cost

Do not endlessly retry.

============================================================
22. AI HEALTH
============================================================

Improve:

AI Platform → System Health

Monitor:

Provider availability
Model availability
Failure rate
Latency
Timeouts
Rate limits
Generation failures
Fallback frequency
Recent errors

Admin should be able to identify if an AI provider/model is having problems.

============================================================
23. AI TEST PLAYGROUND
============================================================

Admin-only feature.

Admin can select:

Capability
Provider
Model
Quality tier
Prompt

Generate a test.

Show:

Result
Latency
Estimated cost
Provider
Model
Request status
Error
Fallback status

This must NOT expose credentials.

============================================================
24. PROMPT MANAGEMENT
============================================================

Improve:

AI Platform → Prompt Management

Prompts must be versioned.

Prompt fields:

Name
Feature
Capability
Version
System prompt
Variables
Status
Model compatibility
Created by
Updated by

Use variables such as:

{{business_name}}
{{business_type}}
{{location}}
{{products}}
{{services}}
{{audience}}
{{brand_voice}}
{{campaign_goal}}
{{platform}}

DO NOT hardcode customer-specific business information inside prompts.

============================================================
25. CONTENT TEMPLATE SYSTEM
============================================================

Improve:

AI Platform → Content Templates

Templates should support:

Feature
Platform
Business category
Campaign type
Language
Region
Plan/entitlement if required
Brand style

Templates provide structure.

AI provides business-specific content.

============================================================
26. BILLING
============================================================

Improve:

Commercial → Plans & Billing

Support:

Subscription
Trial
Active
Past due
Cancelled
Expired
Upgrade
Downgrade
Renewal
Refund

Track:

Customer
Workspace
Plan
Billing provider
Transaction ID
Amount
Currency
Status
Invoice
Date

Reuse the existing billing system.

Do NOT create another billing architecture if one already exists.

============================================================
27. CUSTOMER PAYMENT MANAGEMENT
============================================================

Admin should be able to see:

Revenue
Payments
Subscriptions
Invoices
Refunds
Failed payments
Plan changes
Renewals

Payment provider should be abstracted so future providers can be supported.

============================================================
28. CUSTOMER PLAN CHANGE
============================================================

When Admin changes a customer's plan:

Update:

Subscription
Entitlements
Quality tiers
Limits
Credits according to billing rules

Do NOT directly assign a model.

The AI routing system should determine the model.

============================================================
29. USAGE ANALYTICS
============================================================

Admin should see:

Total AI generations
Text generations
Image generations
Video generations
Credits consumed
Provider cost
Cost by model
Cost by provider
Cost by customer
Cost by plan
Cost by feature
Failure rate
Fallback rate
Average latency

============================================================
30. BUSINESS PROFITABILITY
============================================================

Admin should be able to understand:

Plan revenue
AI provider cost
Credit consumption
Estimated gross margin

Example:

Starter revenue:
₹X

AI cost:
₹Y

Estimated gross margin:
₹Z

Use actual recorded usage where available.

Do not create fake profitability numbers.

============================================================
31. COST PROTECTION
============================================================

Implement configurable safeguards.

Admin can configure:

Global daily AI budget
Monthly AI budget
Provider budget
Model budget
Customer budget
Workspace budget
Plan limit
Feature limit

When a threshold is reached:

Alert admin
or
disable expensive route
or
fallback to cheaper route
or
block generation

Behavior must be configurable.

============================================================
32. AUDIT LOG
============================================================

Use the existing Audit Log.

Record:

Plan changes
Entitlement changes
Quality-tier changes
Routing changes
Model changes
Provider changes
Customer overrides
Credit adjustments
Billing adjustments
Feature activation
Feature deactivation
API configuration changes

============================================================
33. ADMIN DASHBOARD
============================================================

Operations → Overview should show meaningful business metrics.

Examples:

Active customers
Active workspaces
New customers
Subscriptions
Revenue
AI spend
Estimated margin
Credits issued
Credits consumed
Generations
Failed generations
Provider health
Most used features
Most expensive models

Do not add vanity metrics.

============================================================
34. CUSTOMER WEB APP
============================================================

After Phase 1 is implemented and tested, implement Phase 2.

The customer should NOT see:

Provider names
API keys
Provider endpoints
Provider credentials
Internal model cost
Routing rules
Admin quality configuration

The customer should experience:

AI Marketing

NOT:

AI infrastructure.

============================================================
CUSTOMER SIDEBAR
============================================================

Add a NEW separate AI Marketing section.

Do not break the existing sidebar.

Suggested:

AI Marketing
  Business Profile
  Create Post
  Festival Campaigns
  Hiring
  Offers
  Product Showcase
  Content Ideas
  Campaign Planner
  AI History

You may improve these names based on the existing application's design language.

Do not duplicate existing functionality.

============================================================
35. BUSINESS PROFILE CUSTOMER EXPERIENCE
============================================================

Customer can enter:

Business name
Business type
Category
Description
Location
Products
Services
Audience
Brand voice
Brand personality
Website
Logo
Brand colors
Tagline
USPs
Business goals
Social links
Contact details

Clearly distinguish:

Required
Recommended
Optional

Do not make every field mandatory.

============================================================
36. CREATE POST
============================================================

Customer selects:

Platform:

Instagram
Facebook
LinkedIn
etc.

Goal:

Awareness
Engagement
Promotion
Product
Education
Announcement
Other

Optional:

Product/service
Offer
Topic

System automatically uses Business Context.

Generate:

Post concept
Headline
Caption
CTA
Hashtags
Image concept
Image

Hashtag generation should produce a useful set of relevant tags rather than generic spam.

The system should respect the selected platform.

============================================================
37. FESTIVAL CAMPAIGNS
============================================================

Create a Festival Campaign feature.

Customer can:

Search festivals
Browse festivals
Filter by date
Filter by region
Select festival
Select platform
Select product/service
Generate campaign

System generates:

Creative concept
Image
Caption
CTA
Hashtags
Recommended date
Recommended time

Allow:

Preview
Edit
Regenerate
Save
Schedule

Use the existing Calendar.

Do not hardcode only a few festivals.

Use a maintainable festival data system.

============================================================
38. HIRING / APPLY NOW
============================================================

Create a professional hiring feature.

Customer enters:

Job title
Location
Experience
Skills
Employment type
Salary if desired
Benefits
Application method
Contact details

Generate:

Professional recruitment creative
LinkedIn caption
CTA
Relevant hashtags

Never invent missing job information.

============================================================
39. OFFERS
============================================================

Create an Offers feature.

Customer enters:

Product/service
Offer
Discount
Price
Validity
CTA

Generate:

Creative
Headline
Caption
CTA
Hashtags

Never invent prices, discounts or validity dates.

============================================================
40. PRODUCT SHOWCASE
============================================================

Customer can:

Select product
Upload product image
Provide product information

AI generates:

Product-focused creative
Caption
Benefits
CTA
Hashtags

If the selected AI route supports reference images, use the appropriate capability.

============================================================
41. CONTENT IDEAS
============================================================

Generate business-aware content ideas.

Customer can choose:

7 days
14 days
30 days
Custom

Ideas should be based on:

Business
Audience
Products
Services
Goals
Platform

============================================================
42. CAMPAIGN PLANNER
============================================================

Customer provides:

Marketing goal.

Example:

"I want to promote my new product."

AI creates:

Campaign objective
Audience
Platforms
Content themes
Post ideas
Creative concepts
Captions
CTAs
Schedule

Customer must review before publishing.

============================================================
43. CUSTOMER AI EXPERIENCE
============================================================

The customer must NEVER select:

Provider
Model
API
Deployment
API key

unless explicitly enabled by a future advanced feature.

Instead the system automatically determines:

Plan
→ Entitlement
→ Quality tier
→ Routing
→ Model
→ Provider

============================================================
44. CUSTOMER USAGE
============================================================

Show simple customer-friendly information.

Example:

Credits:

120 / 200 used

Image generations:

12 / 20 used

Text generations:

31 / 60 used

Do NOT show:

Azure cost
Model cost
Provider cost

unless intentionally exposed in a future feature.

============================================================
45. UPGRADE EXPERIENCE
============================================================

When customer reaches a limit:

Show:

"You've reached your monthly image generation limit."

Then provide:

View plans
Upgrade
Continue with available features

Do not expose technical model/provider information.

============================================================
46. CUSTOMER PLAN EXPERIENCE
============================================================

Customer experience should be driven dynamically by entitlements.

Do NOT write:

if Starter
if Pro
if Premium

throughout frontend code.

Instead:

Frontend requests current entitlements.

Backend enforces them.

Example:

feature:
festival_campaign

enabled:
true

limit:
20

Frontend renders accordingly.

============================================================
47. BACKEND ENFORCEMENT
============================================================

IMPORTANT:

Frontend checks are for UX only.

All important authorization and entitlement checks must happen server-side.

Never trust:

plan values
credit balances
feature flags
generation limits

sent by the client.

============================================================
48. GENERATION PIPELINE
============================================================

The final generation flow should be:

Customer Request
        ↓
Authentication
        ↓
Workspace
        ↓
Business Context
        ↓
Feature Entitlement Check
        ↓
Credit / Usage Check
        ↓
Quality Tier
        ↓
Routing Policy
        ↓
Select Model
        ↓
Select Provider
        ↓
Generate Text
        ↓
Generate Image if required
        ↓
Brand / Template Composition
        ↓
Preview
        ↓
Save to Content Library
        ↓
Schedule / Publish

============================================================
49. IMAGE GENERATION ARCHITECTURE
============================================================

Do not rely on image generation models to perfectly render all business-critical text.

For social media advertising:

AI image model should primarily generate:

Product
Background
Lifestyle
Scene
Visual composition
Atmosphere

The application/template layer should handle:

Logo
Price
Offer
CTA
Phone
Website
Business name
Important promotional text

This gives much more reliable advertising creatives.

============================================================
50. CONTENT SAFETY / FACTUALITY
============================================================

AI must never invent:

Prices
Offers
Awards
Certifications
Reviews
Phone numbers
Addresses
Products
Services
Business claims

If information does not exist:

Omit it
or
ask the customer.

============================================================
51. MULTI-TENANT SECURITY
============================================================

Every business/workspace must be isolated.

Customer A must NEVER access:

Customer B business data
Customer B content
Customer B credits
Customer B API configuration
Customer B usage
Customer B billing
Customer B social accounts

Enforce tenant isolation at the backend/database layer.

============================================================
52. API SECURITY
============================================================

Never expose:

API keys
Provider credentials
Internal endpoints
Admin configuration
Provider cost data

to customer frontend.

All AI calls should happen through secure backend/server-side services.

============================================================
53. DATABASE DESIGN
============================================================

Before implementing schema changes, inspect the existing database.

Do not create duplicate tables/entities.

Where appropriate, the architecture should support entities conceptually similar to:

Workspace
BusinessProfile
Plan
PlanEntitlement
Entitlement
QualityTier
RoutingPolicy
AIRoute
AIProvider
AIModel
AIProviderCredential
CustomerAIOverride
CreditLedger
UsageRecord
Generation
Subscription
Payment
Prompt
PromptVersion
ContentTemplate
AuditEvent

BUT:

Do not blindly create these tables.

First determine which existing entities already serve these purposes.

Reuse and migrate existing structures where possible.

============================================================
54. BACKWARD COMPATIBILITY
============================================================

Existing functionality must continue to work.

Especially:

Existing Content
Existing Calendar
Existing Social Accounts
Existing Billing
Existing Authentication
Existing Workspaces
Existing Admin Platform settings
Existing API management
Existing AI providers
Existing AI routing

Do not rewrite them without a strong architectural reason.

============================================================
55. FEATURE FLAGS
============================================================

Use the existing Feature Flags system for:

New AI Marketing features
Beta AI models
Experimental routes
New providers
New campaign types

Do not create another feature flag system.

============================================================
56. BACKGROUND JOBS
============================================================

Reuse existing Background Jobs.

Use jobs for:

Bulk generation
Campaign generation
Festival campaigns
Image generation
Scheduled content
Large AI workflows

Do not create a duplicate queue.

============================================================
57. OBSERVABILITY
============================================================

Every AI generation should have a traceable lifecycle.

Track:

Request
Workspace
Feature
Quality tier
Routing policy
Provider
Model
Status
Latency
Credits
Estimated cost
Actual cost if available
Fallback
Error

This allows debugging and profitability analysis.

============================================================
58. ADMIN MODEL SWITCHING
============================================================

One of the most important admin capabilities:

I should be able to change the model behind a quality tier without changing the customer plan.

Example:

Premium Image Tier

Current:

Model A
Provider A

Admin changes to:

Model B
Provider B

Existing Premium customers automatically use the new route.

No customer-side code change.

No plan migration required.

============================================================
59. CUSTOMER-SPECIFIC EXPERIMENTATION
============================================================

Allow Admin to temporarily assign:

Customer A
→ Premium image model

while they remain on Starter/Pro if appropriate.

This should be:

explicit
auditable
reversible
secure

This is useful for:

Testing
Beta customers
Enterprise contracts
Support
Promotional access

============================================================
60. ADMIN COST OPTIMIZATION
============================================================

The system should allow me to optimize AI costs without changing customer-facing features.

Example:

Starter Image Tier:

Model A
Cost = low

Pro Image Tier:

Model B
Cost = medium

Premium Image Tier:

Model C
Cost = high

If Model B becomes too expensive:

Admin can change:

Standard Image Tier
→ Model D

without changing the Pro plan.

============================================================
61. ADMIN ANALYTICS
============================================================

Admin should be able to answer:

Which customers use the most AI?

Which plans consume the most credits?

Which models cost the most?

Which provider costs the most?

Which feature generates the most usage?

Which model fails most often?

Which route is fastest?

Which plan has the highest AI cost?

What is estimated margin by plan?

What is the cost per generated image?

What is the cost per generated text?

============================================================
62. ADMIN ALERTS
============================================================

Support alerts for:

Provider outage
High AI spend
Unusual customer usage
Credit exhaustion
High failure rate
Model failure
API authentication failure
Rate limit
Billing failure

Reuse existing notification infrastructure if available.

============================================================
63. ADMIN PERMISSIONS
============================================================

Admin roles should control sensitive operations.

Examples:

Super Admin
Operations Admin
Billing Admin
AI Admin
Support Admin
Content Admin

Do not create roles if the existing system already provides equivalent functionality.

Use the existing authorization architecture where possible.

============================================================
64. ADMIN AUDITABILITY
============================================================

Every sensitive operation must be traceable.

Example:

Admin X

changed:

Customer Y

from:

Standard Image Tier

to:

Premium Image Tier

Reason:

Beta testing

Timestamp:

...

============================================================
65. IMPLEMENTATION ORDER
============================================================

Implement in this order.

PHASE 1:

1. Audit existing application
2. Audit database
3. Audit Admin Panel
4. Audit AI provider system
5. Audit AI routing
6. Audit billing
7. Audit credits
8. Audit usage
9. Audit customer/workspace system

Then produce an architecture report.

PHASE 1A:

Implement/fix:

Plan system
↓
Entitlements
↓
Quality tiers
↓
Routing policies
↓
AI models
↓
AI providers

PHASE 1B:

Implement:

Customer AI overrides
Credit ledger
Usage tracking
Cost tracking
Plan economics
Billing integration
AI health
Admin testing

PHASE 1C:

Improve Admin UI.

Do not change the existing Platform sidebar.

PHASE 1D:

Test:

Starter
Pro
Premium

using configurable test plans.

Verify:

Entitlements
Limits
Credits
Routing
Fallback
Usage
Costs

PHASE 2:

Implement Customer AI Marketing features.

============================================================
66. TESTING REQUIREMENTS
============================================================

Create tests for:

Tenant isolation
Plan entitlement
Credit consumption
Credit refund
Plan upgrade
Plan downgrade
Model routing
Provider routing
Quality tier routing
Customer override
Fallback
Usage tracking
Cost tracking
API security
Billing integration
Feature flags
Background jobs

Test at least:

Starter customer
Pro customer
Premium customer

Also test:

Customer-specific override.

============================================================
67. IMPORTANT UI PRINCIPLE
============================================================

Do not make the UI feel like an AI infrastructure dashboard for customers.

Customer UI:

Simple
Business-focused
Marketing-focused

Admin UI:

Technical
Operational
Financial
Configurable

The Admin controls complexity.

The Customer experiences simplicity.

============================================================
68. FINAL ARCHITECTURE
============================================================

The final system should conceptually be:

                    SOCIALAPP
                        |
          +-------------+-------------+
          |                           |
      ADMIN PANEL                CUSTOMER APP
          |                           |
          |                           |
   Customer Management          Business Profile
   Plans & Billing              Create Post
   Entitlements                 Festival Campaigns
   Quality Tiers                Hiring
   AI Routing                   Offers
   AI Providers                 Product Showcase
   AI Models                    Content Ideas
   API Management               Campaign Planner
   Credits                      AI History
   Usage
   Costs
   Analytics
   Security
          |
          ↓
     AI CONTROL PLANE
          |
          ↓
       ENTITLEMENTS
          |
          ↓
      QUALITY TIERS
          |
          ↓
     ROUTING POLICIES
          |
          ↓
      AI MODEL CATALOG
          |
          ↓
      AI PROVIDERS
          |
     +----+----+
     |         |
   TEXT      IMAGE
     |         |
     +----+----+
          |
          ↓
   BUSINESS CONTEXT
          |
          ↓
   CONTENT GENERATION
          |
          ↓
   BRAND/TEMPLATE ENGINE
          |
          ↓
    CONTENT LIBRARY
          |
          ↓
       CALENDAR
          |
          ↓
   SOCIAL PUBLISHING

============================================================
69. ABSOLUTE RULES
============================================================

DO NOT:

- hardcode Starter/Pro/Premium logic everywhere
- hardcode specific AI models
- hardcode specific AI providers
- hardcode business categories
- hardcode customer business information
- expose provider credentials
- expose provider costs to customers
- create duplicate billing
- create duplicate credits
- create duplicate calendar
- create duplicate social account system
- create duplicate feature flag system
- create duplicate background job system
- break existing functionality
- redesign the existing Platform sidebar
- put API keys in frontend
- trust frontend entitlement checks
- allow cross-tenant data access
- invent customer business information
- invent prices/offers/reviews/claims

============================================================
70. MOST IMPORTANT FINAL REQUIREMENT
============================================================

The application must be designed so that I can operate the SaaS without modifying source code every time I want to change:

- customer plan
- feature availability
- credit limits
- generation limits
- AI quality
- AI model
- AI provider
- fallback provider
- customer AI override
- AI cost configuration
- feature availability
- beta features

These should be controlled from the Admin Panel wherever technically appropriate.

The customer application should consume this configuration dynamically.

The ultimate goal is:

ADMIN CONFIGURES THE BUSINESS.

CUSTOMER USES THE PRODUCT.

AI ROUTING HANDLES THE COMPLEXITY.

============================================================
START NOW
============================================================

Do NOT modify code yet.

First inspect the complete existing project and return:

1. Current architecture
2. Existing database entities
3. Existing Admin features
4. Existing Customer features
5. Existing AI architecture
6. Existing billing architecture
7. Existing credit architecture
8. Existing routing architecture
9. What can be reused
10. What needs to change
11. Proposed database changes
12. Proposed API/service changes
13. Proposed Admin UI changes
14. Proposed Customer UI changes
15. Migration strategy
16. Potential risks

Then provide the implementation plan in phases.

WAIT FOR CONFIRMATION before performing large-scale changes.
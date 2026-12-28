I want to add a NEW, independent module to my existing SocialApp SaaS called:

AI Marketing

IMPORTANT:

This must be an ADDITIVE feature.

Do NOT replace, redesign, refactor, or break my existing Create, Content, Calendar, Brand, Social Accounts, Analytics, Billing, Settings, or any other currently working functionality.

The existing application is already working.

I want this new module to sit separately in the sidebar and provide an AI-powered marketing system for businesses.

========================================================
CORE PRODUCT IDEA
========================================================

The goal is NOT to create a simple AI image generator.

The goal is to create a BUSINESS-AWARE AI MARKETING ASSISTANT.

A customer should be able to tell the system about their business once.

Example:

Business:
Shoe Store

Business name:
ABC Footwear

Location:
Ahmedabad

Products:
Men's shoes, women's shoes, sports shoes, sandals

Target customers:
18-45

Price range:
₹500 - ₹5,000

Business description:
Affordable and premium footwear for everyday use and sports.

Brand tone:
Modern, friendly, energetic

Then the system should use this information automatically across all AI Marketing features.

Another customer could instead be:

Restaurant
Salon
Gym
Real Estate Agency
Clothing Store
Electronics Shop
Coaching Institute
Jewellery Store
Doctor/Clinic
Travel Agency
Digital Agency
Home Service
etc.

DO NOT hardcode any business type.

The system must be generic and dynamically adapt to the business profile.

========================================================
FIRST STEP — AUDIT EXISTING APPLICATION
========================================================

DO NOT WRITE CODE FIRST.

First inspect my entire existing project and understand:

1. Project architecture
2. Framework
3. Routing
4. Sidebar/navigation
5. Authentication
6. User/workspace/tenant structure
7. Database
8. ORM
9. Existing Brand system
10. Existing Content system
11. Existing Calendar
12. Existing Social Accounts
13. Existing API/provider management
14. Existing admin panel
15. Existing AI integrations
16. Existing image generation
17. Existing text generation
18. Existing media storage
19. Existing billing/usage system
20. Existing scheduling system
21. Existing reusable UI components

Most importantly:

I ALREADY HAVE AN ADMIN PANEL FOR MANAGING API PROVIDERS AND API CREDENTIALS.

Do NOT create a new API-key management system without checking the existing implementation.

Understand how the current admin panel manages:

- providers
- API keys
- endpoints
- models
- provider status
- configuration
- usage
- errors

Reuse the existing architecture.

The new AI Marketing module should call the existing backend/provider abstraction.

Do NOT expose API keys to the browser.

========================================================
PHASE 1 OUTPUT
========================================================

Before implementing anything, explain:

- How my current architecture works
- Where the new module should connect
- Which existing components can be reused
- Which existing database tables can be reused
- Which existing APIs can be reused
- Which new tables/entities are actually required
- How the new AI provider calls will work
- How generated content should connect to my existing Content Library
- How generated posts should connect to my existing Calendar
- How social accounts should be reused

Do not duplicate existing functionality.

========================================================
NEW SIDEBAR MODULE
========================================================

Add a new top-level sidebar section:

AI Marketing

It should be separate from the existing:

Create
Content
Calendar
etc.

Suggested structure:

AI Marketing
│
├── Business Profile
├── Content Post
├── Festival Campaigns
├── Hiring / Apply Now
├── Offers & Promotions
├── Product / Service Showcase
├── Reviews & Testimonials
├── Content Ideas
├── Campaigns
└── AI History

Use my existing sidebar design.

Do NOT move existing menu items.

Do NOT rename existing menu items.

Do NOT redesign the existing navigation.

========================================================
1. BUSINESS PROFILE
========================================================

This is the foundation of the entire feature.

Create:

/dashboard/ai-marketing/business-profile

The user should provide business information once.

Do NOT make every field mandatory.

Use a combination of:

- required core information
- optional information
- progressive profile completion

The AI should still work when some information is missing.

--------------------------------------------------------
BUSINESS BASICS
--------------------------------------------------------

Fields:

Business Name *
Business Type *
Business Category
Business Description
Website
Phone
Email
Address
City
State
Country

Business Type should support free-form/dynamic categorization rather than a hardcoded limited list.

Example:

Shoe Store
Restaurant
Salon
Gym
Real Estate
etc.

--------------------------------------------------------
PRODUCTS / SERVICES
--------------------------------------------------------

Allow the user to add multiple products/services.

Each product/service can contain:

Name
Description
Category
Price
Price range
Features
Benefits
Target customer
Product image
Product URL

Do not force all fields.

Example:

Product:
Running Shoes

Price:
₹2,999

Features:
Lightweight, breathable, cushioned

--------------------------------------------------------
TARGET AUDIENCE
--------------------------------------------------------

Optional fields:

Age range
Gender
Location
Interests
Customer type
Income segment
B2B/B2C
Other audience information

The AI should use this information when generating content.

--------------------------------------------------------
BRAND INFORMATION
--------------------------------------------------------

Allow:

Logo
Brand colors
Preferred fonts if supported
Brand tone
Communication style
Tagline
Brand keywords
Words to avoid
Words to prefer

Example tones:

Professional
Friendly
Premium
Luxury
Youthful
Funny
Minimal
Traditional
Energetic

Do not force the user to select only predefined options.

Allow custom descriptions.

--------------------------------------------------------
SOCIAL MEDIA
--------------------------------------------------------

Allow users to connect/select:

Instagram
Facebook
LinkedIn
Other supported platforms

Reuse my existing Social Accounts system.

Do NOT create duplicate social-account management.

========================================================
AI BUSINESS PROFILE
========================================================

After the user enters information, create an internal structured business context.

Example:

BusinessContext:

{
  businessIdentity,
  category,
  location,
  products,
  services,
  audience,
  brandVoice,
  visualStyle,
  offers,
  socialPlatforms,
  restrictions
}

This context should be reused by all AI Marketing features.

The user should NOT have to repeatedly enter the same information.

========================================================
2. CONTENT POST
========================================================

Create:

/dashboard/ai-marketing/post

Purpose:

Generate a complete social media post based on the Business Profile.

The user should choose:

Platform:
Instagram
Facebook
LinkedIn
etc.

Content objective:

Brand Awareness
Product Promotion
Educational
Engagement
Lead Generation
Traffic
Sales
Community
Announcement

Optional:

Product/service
Topic
Offer
Campaign
Special instructions

None of these should unnecessarily be mandatory.

--------------------------------------------------------
OUTPUT
--------------------------------------------------------

Generate:

1. Post concept
2. Headline
3. Caption
4. CTA
5. Hashtags
6. Image-generation prompt
7. Social image/creative

For Instagram/Facebook:

Generate at least 15 relevant hashtags when hashtags are appropriate.

Do NOT generate random generic hashtags just to reach 15.

Hashtags should be relevant to:

Business
Product
Location
Industry
Audience
Campaign

For LinkedIn:

Use professional hashtags and LinkedIn-appropriate copy.

Platform-specific content should NOT simply be copied between platforms.

========================================================
IMAGE GENERATION
========================================================

Use the configured image provider through my existing admin/provider system.

The image model should receive the business/product context.

For example:

A shoe business should generate footwear advertising.

A restaurant should generate food advertising.

A salon should generate beauty/hair-related advertising.

Do not hardcode any of these.

========================================================
CRITICAL DESIGN RULE
========================================================

Do NOT depend on the image model to generate important business text.

Avoid asking the image model to render:

- prices
- phone numbers
- addresses
- URLs
- offers
- exact CTA
- important brand text

Instead:

AI image model:
Generate the visual.

Application/template layer:
Add the actual business information and advertising copy.

This gives consistent and editable creatives.

========================================================
3. FESTIVAL CAMPAIGNS
========================================================

Create:

/dashboard/ai-marketing/festivals

This should be an Indian festival marketing system.

Do NOT hardcode a static festival list into the frontend.

The system should have a maintainable festival/calendar data source or configuration.

The user should be able to:

- search festivals
- filter festivals
- select a festival
- see upcoming festivals
- select year
- select date
- create campaign

Examples may include:

Diwali
Holi
Navratri
Dussehra
Raksha Bandhan
Janmashtami
Ganesh Chaturthi
Eid
Christmas
Independence Day
Republic Day
Makar Sankranti
Onam
Pongal
Baisakhi
etc.

But the implementation must NOT be limited to this list.

The system should support regional and newly added festivals through data/configuration.

--------------------------------------------------------
FESTIVAL GENERATION
--------------------------------------------------------

After selecting a festival:

Automatically combine:

Business Profile
+
Festival
+
Business location
+
Target audience
+
Brand voice
+
Products/services

Then generate:

Festival campaign concept
Festival headline
Caption
CTA
Relevant hashtags
Image prompt
Social image
Suggested posting date/time

The content should be business-specific.

Example:

A shoe store + Diwali

should NOT simply generate:

"Happy Diwali! 🪔"

It should create a marketing concept related to footwear/business while remaining appropriate to the festival.

========================================================
FESTIVAL SCHEDULING
========================================================

After generation:

Show:

Post date
Recommended posting time
Platform
Caption
Image

Allow:

Schedule
Save Draft
Add to Calendar
Edit
Regenerate

Reuse my EXISTING Calendar system.

Do not create another calendar.

========================================================
4. HIRING / APPLY NOW
========================================================

Create:

/dashboard/ai-marketing/hiring

This is for recruitment marketing.

The user can provide:

Job title
Department
Location
Employment type
Experience
Skills
Salary/range (optional)
Benefits
Application method
Contact information
Deadline (optional)

Do not make every field mandatory.

Generate:

1. Professional recruitment headline
2. Job description summary
3. LinkedIn post
4. Professional hashtags
5. Recruitment creative/image
6. CTA

The visual should be professional and appropriate for recruitment.

Do not generate misleading candidate requirements.

Optimize the copy separately for LinkedIn.

Allow:

Save
Edit
Download
Schedule
Publish through existing social account system if supported

========================================================
5. OFFERS & PROMOTIONS
========================================================

Create:

/dashboard/ai-marketing/offers

Allow businesses to create promotional campaigns.

Fields:

Offer name
Product/service
Discount
Price
Validity
Target audience
Location
CTA
Additional details

Most fields should be optional.

Generate:

Offer headline
Promotional copy
Caption
CTA
Hashtags
Creative
Suggested campaign duration
Suggested posting dates

The system should NOT invent:

prices
discount percentages
contact details
business claims

If information is missing, either omit it or ask the user.

Never fabricate business facts.

========================================================
6. PRODUCT / SERVICE SHOWCASE
========================================================

Create:

/dashboard/ai-marketing/showcase

Purpose:

Turn an existing product/service into marketing content.

User selects an existing product/service from Business Profile.

Optional:

Upload product image
Add additional instructions
Select platform
Select visual style

Generate:

Product headline
Benefits
Caption
CTA
Hashtags
Product visual
Platform-specific content

If the user uploads a product image, use the configured image model's image/reference capabilities where supported.

Do not unnecessarily modify the identity of the product.

========================================================
7. REVIEWS & TESTIMONIALS
========================================================

Create:

/dashboard/ai-marketing/reviews

Allow the business to provide:

Customer review/testimonial
Customer name (optional)
Product/service
Rating
Additional context

Generate a professional social-media testimonial creative.

Do not fabricate reviews.

The AI can improve formatting and presentation but must preserve the meaning of the original review.

Generate:

Headline
Short testimonial
Caption
CTA
Hashtags
Creative

========================================================
8. CONTENT IDEAS
========================================================

Create:

/dashboard/ai-marketing/ideas

The system should automatically generate a content plan based on the Business Profile.

For example:

30 content ideas

categorized into:

Educational
Promotional
Engagement
Behind the Scenes
Product
Service
Festival
Seasonal
Customer Stories
Tips
FAQs
Industry Trends
Community
Hiring

The categories must adapt to the business.

A restaurant should receive restaurant-relevant ideas.

A shoe store should receive footwear-relevant ideas.

A real estate company should receive property-related ideas.

Do NOT hardcode industry-specific outputs.

========================================================
9. AI CAMPAIGN PLANNER
========================================================

Create:

/dashboard/ai-marketing/campaigns

This should allow a user to describe a goal:

Example:

"I want more customers for my new running shoes."

The system should automatically propose:

Campaign objective
Target audience
Content themes
Number of posts
Suggested platforms
Post sequence
Recommended dates
Creative concepts
Captions
Hashtags
Images
CTA

The user should be able to review and edit everything before scheduling.

Do NOT automatically publish anything without explicit user confirmation.

========================================================
10. AI CONTENT CALENDAR
========================================================

The AI Marketing module should work with the existing Calendar.

The AI can recommend:

What to post
When to post
Which platform
Content type
Campaign
Caption
Creative

But the existing Calendar remains the source of truth.

Do not create a second calendar.

========================================================
11. AI MARKETING HISTORY
========================================================

Create:

/dashboard/ai-marketing/history

Show previously generated:

Posts
Festival campaigns
Hiring posts
Offers
Showcases
Testimonials
Campaigns

Each record should contain:

Type
Business
Platform
Provider
Model
Status
Created date
Generated asset
Cost if available

Actions:

View
Edit
Regenerate
Duplicate
Download
Save to Content
Schedule

========================================================
12. PROVIDER / API ARCHITECTURE
========================================================

VERY IMPORTANT.

I manage AI providers and API credentials from my ADMIN PANEL.

First inspect how this currently works.

Do NOT create another provider-management system.

The AI Marketing module must use the existing provider abstraction.

For example:

AI Marketing UI
        ↓
Application Backend
        ↓
AI Provider Service
        ↓
Configured Provider
        ↓
Model

The provider could be:

Azure
OpenAI
Hugging Face
Other supported providers

The actual provider should be configurable through the existing admin panel.

The AI Marketing module should not care which provider is being used.

========================================================
13. AZURE FLUX SUPPORT
========================================================

I currently have Azure AI Foundry configured with:

FLUX.2-pro
Global Standard deployment

Use it through the existing provider configuration.

Do not hardcode:

API key
endpoint
deployment
model credentials

The admin configuration should determine which model/provider is active.

The architecture must allow another image provider to be added later without changing the AI Marketing UI.

========================================================
14. TEXT AI + IMAGE AI
========================================================

Keep text generation and image generation logically separate.

Text AI:

Business understanding
Content strategy
Caption
Hashtags
CTA
Campaign ideas
Prompts

Image AI:

Visual generation
Product visuals
Advertising imagery
Festival imagery
Recruitment imagery

Then:

Template/Composition layer

adds:

Logo
Brand colors
Offer
Price
CTA
Business information
Typography

========================================================
15. BUSINESS MEMORY
========================================================

The AI should reuse the Business Profile automatically.

The user should not repeatedly provide:

Business name
Business type
Location
Brand tone
Products
Audience

Every generation should automatically load the relevant Business Profile context.

However:

Allow the user to override information for a specific generation.

Example:

Default business:

ABC Footwear

But this particular campaign:

Product:
Running Shoes

Audience:
College students

The temporary campaign context should override the default profile where appropriate.

========================================================
16. OPTIONAL FIELDS / PROGRESSIVE SETUP
========================================================

Do NOT make the Business Profile a giant mandatory form.

Use:

Required:
Business name
Business category/type

Recommended:
Description
Location
Products/services
Audience
Brand tone

Optional:
Website
Phone
Prices
Brand colors
Logo
Tagline
etc.

Show:

Profile completeness: 65%

But even at 30% completion, the AI should still work.

The system can tell the user:

"Adding your products and target audience will improve generated content."

========================================================
17. AI SHOULD NEVER INVENT BUSINESS FACTS
========================================================

This is extremely important.

The system must not invent:

Prices
Discounts
Phone numbers
Addresses
Products
Services
Opening hours
Awards
Certifications
Customer reviews
Guarantees
Business claims

If information is missing:

Either omit it
OR ask the user
OR clearly mark it as something the user needs to provide.

========================================================
18. ADMIN CONTROLS
========================================================

Reuse the existing Admin Panel.

The admin should be able to manage:

AI providers
Text models
Image models
Provider status
API credentials
Usage limits
Generation limits
Default models
Feature availability

If equivalent functionality already exists, reuse it.

Do not duplicate it.

Potential feature-level controls:

AI Marketing enabled
Image generation enabled
Festival campaigns enabled
Hiring enabled
Campaign planner enabled

========================================================
19. USAGE & COST
========================================================

Reuse the existing billing/usage architecture.

Track:

workspace
user
feature
provider
model
request
generation
tokens where applicable
image generation
estimated cost
status
timestamp

Example feature values:

POST
FESTIVAL
HIRING
OFFER
SHOWCASE
REVIEW
CAMPAIGN

Do not create a second billing system.

========================================================
20. SECURITY
========================================================

API credentials must never be exposed to:

React
browser
localStorage
sessionStorage
URL parameters
client-side state

All provider calls must happen server-side.

Use the application's existing authorization system.

Ensure workspace isolation.

A business from Workspace A must never be accessible to Workspace B.

========================================================
21. UI EXPERIENCE
========================================================

The experience should feel like an AI marketing assistant, not a technical AI tool.

For example:

AI Marketing

"Tell us what you want to achieve."

Then provide easy actions:

Create a Post
Create Festival Campaign
Create Hiring Post
Create Offer
Showcase Product
Create Testimonial
Get Content Ideas
Plan Campaign

Avoid exposing unnecessary technical concepts such as:

temperature
tokens
API endpoint
model parameters

Those belong in the admin/provider layer.

========================================================
22. SMART DEFAULTS
========================================================

The system should automatically determine:

Best content structure
Best platform format
Relevant hashtags
Relevant visual concept
Appropriate tone
Suggested CTA
Recommended posting time
Relevant festival context
Recommended content category

But the user must always be able to edit the generated result.

========================================================
23. MULTI-PLATFORM CONTENT
========================================================

Do not simply copy the same content to every platform.

Generate platform-specific variations.

Instagram:

Visual-first
Engaging caption
Relevant hashtags

Facebook:

More conversational
Community-oriented

LinkedIn:

Professional
Business-oriented
Relevant hashtags

Other platforms:

Follow platform-specific best practices where supported.

========================================================
24. HUMAN APPROVAL
========================================================

AI should NEVER automatically publish content unless the user explicitly enables an automation feature.

Default flow:

Generate
↓
Review
↓
Edit
↓
Approve
↓
Schedule/Publish

This should integrate with the existing Content and Calendar systems.

========================================================
25. IMPLEMENTATION ORDER
========================================================

PHASE 1
Audit existing application.

NO CODE CHANGES.

PHASE 2
Provide architecture proposal.

NO CODE CHANGES.

PHASE 3
Implement Business Profile.

PHASE 4
Implement shared AI Marketing service/context.

PHASE 5
Implement Content Post.

PHASE 6
Implement Festival Campaigns.

PHASE 7
Implement Hiring / Apply Now.

PHASE 8
Implement Offers & Promotions.

PHASE 9
Implement Product/Service Showcase.

PHASE 10
Implement Reviews/Testimonials.

PHASE 11
Implement Content Ideas.

PHASE 12
Implement Campaign Planner.

PHASE 13
Integrate with existing Content Library and Calendar.

PHASE 14
Implement AI Marketing History.

PHASE 15
Testing and regression testing.

========================================================
26. DO NOT OVERENGINEER THE FIRST VERSION
========================================================

Build the architecture so it can scale, but do not build unnecessary complexity.

The MVP priority should be:

1. Business Profile
2. AI Post
3. Festival Campaign
4. Hiring
5. Product/Service Showcase
6. Offers
7. Calendar integration
8. Content Library integration

Then add:

Reviews
Content Ideas
Campaign Planner
Advanced automation

========================================================
27. FINAL ACCEPTANCE CRITERIA
========================================================

The final implementation should allow this workflow:

User creates Business Profile
        ↓
System understands the business
        ↓
User opens AI Marketing
        ↓
Selects "Create Post"
        ↓
Selects Instagram
        ↓
Selects product/service (optional)
        ↓
AI creates:
        Caption
        CTA
        Hashtags
        Image concept
        Image
        ↓
User reviews
        ↓
User edits if required
        ↓
Save to Content Library
        ↓
Schedule through EXISTING Calendar


Another workflow:

Business Profile
        ↓
Festival Campaign
        ↓
Select festival
        ↓
AI understands business + festival
        ↓
Generate:
Caption
Hashtags
Creative
CTA
Recommended date/time
        ↓
Review
        ↓
Schedule using EXISTING Calendar


Another workflow:

Business Profile
        ↓
Hiring / Apply Now
        ↓
Enter job information
        ↓
Generate:
Professional LinkedIn post
Caption
Hashtags
Recruitment creative
        ↓
Review
        ↓
Schedule/Publish


IMPORTANT:

Do not hardcode any specific business such as a pizza shop or shoe shop.

Those are only examples.

The entire system must be generic and driven by the customer's Business Profile.

========================================================
FINAL INSTRUCTION
========================================================

FIRST AUDIT MY EXISTING PROJECT.

Do not immediately start implementing.

Show me:

1. Current architecture
2. Current API/provider architecture
3. Current admin API management
4. Current database structure relevant to this feature
5. Current Content system
6. Current Calendar system
7. Current Social Accounts system
8. Current Brand system
9. What can be reused
10. What needs to be added
11. Proposed database changes
12. Proposed routes
13. Proposed sidebar structure
14. Proposed AI provider flow

Then wait for confirmation before making large architectural changes.

The most important requirement is:

BUILD THIS AS A NEW, MODULAR AI MARKETING PRODUCT INSIDE MY EXISTING SAAS WITHOUT BREAKING ANYTHING THAT CURRENTLY WORKS.
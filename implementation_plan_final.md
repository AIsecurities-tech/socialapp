# SocialApp — Phase 2 Final Implementation Plan

This is the final, corrected implementation plan for Phase 2. This plan acts as the strict contract for all architecture, UI, and backend work moving forward. 

No code will be written and no schemas will be migrated until this exact plan is explicitly approved.

---

## A. Exact Prisma Schema Changes
*All changes are strictly additive. No tables or columns will be dropped during Phase 2 development.*

**New Models:**
1.  **Entitlements:** `Entitlement`, `PlanEntitlement`
2.  **Architecture:** `Feature`, `Capability`, `FeatureCapability`, `ModelCapability`
3.  **Routing:** `QualityTier`, `RoutingPolicy`, `WorkspaceAIOverride`
4.  **Generation & Audit:** `PromptTemplate`, `PromptVersion`, `AIGenerationRecord`
5.  **Cost Protection:** `CostProtectionRule`
6.  **Business Intelligence:** `BrandProfile`, `BrandVoice`, `AudienceProfile`, `Product`, `Service`, `Offer`, `BrandAsset`
7.  **Campaigns:** `Campaign`, `ContentItem`, `PlatformVariant`

**Modified Models:**
*   `AIModel`: Add relations to `ModelCapability`, `AIGenerationRecord`, and `configurationMetadata`.

---

## B. Migration Order
1.  **Schema Definition:** Update `schema.prisma`.
2.  **Schema Migration:** `npx prisma migrate dev --name phase2_architecture`
3.  **Backfill:** Execute idempotency-safe backfill script on legacy data.
4.  **Backfill Validation:** Test data integrity on new records.
5.  **V2 Shadow/Parallel Validation:** Run V2 queries alongside V1 to verify matches.
6.  **Feature-Flagged V2 Activation:** Enable the new UI and Routing Engine per-workspace.
7.  **Legacy Retirement:** Deprecate `AIRoutingRule` and legacy `Plan` limits *only* after verification.

---

## C. Backfill Strategy
A dedicated script (`packages/db/src/migrate-phase2a.ts`) will:
*   Read legacy Plan columns (e.g., `textGenLimit`) and upsert `PlanEntitlement` records.
*   Read `AIRoutingRule` and upsert `QualityTier`, `RoutingPolicy`, and link them to `AIModel`.
*   Seed the initial `Feature` and `Capability` dictionary.
*   **Idempotency:** All upserts will use unique keys (`[planId, entitlementId]`, etc.) to allow safe reruns without duplication.

---

## D. Exact Files to Create/Modify
*   **DB/Schema:** `packages/db/prisma/schema.prisma`
*   **Routing & AI Engine:**
    *   `packages/core/src/ai/routing.service.v2.ts` (NEW)
    *   `packages/core/src/entitlements/entitlement.service.ts` (NEW)
    *   `packages/core/src/ai/capability-matrix.service.ts` (NEW)
*   **Business Intelligence:**
    *   `packages/core/src/business/business-context.service.ts` (NEW)
*   **Credits:**
    *   `packages/core/src/credits/credit.service.ts` (MODIFY: implement state machine)
*   **Web Portal UX:**
    *   `apps/web/src/app/(dashboard)/marketing/*` (NEW: AI Marketing Dashboard)
*   **Admin Control Plane:**
    *   `apps/admin/src/app/(panel)/ai/*` (NEW: Routing/Model/Tier configuration)
    *   `apps/admin/src/app/(panel)/customers/[id]/*` (MODIFY: Add Customer 360 AI tabs)

---

## E. Core Services
1.  **RoutingServiceV2:** Executes the exact 11-step routing resolution pipeline.
2.  **EntitlementService:** Manages access checks based on `PlanEntitlement` vs overrides.
3.  **BusinessContextService:** Assembles the context payload from `BrandProfile`, `Products`, `Voice`, and `Assets` automatically.
4.  **CreditService:** Manages the reservation and settlement lifecycle (Immutable ledger).

---

## F. BullMQ Workers / Jobs
*   `packages/core/src/queue/generation.worker.ts`: Handles async generation, invokes provider, logs to `AIGenerationRecord`, and handles credit settlement.
*   `packages/core/src/queue/cost-aggregation.worker.ts`: Nightly/hourly job calculating daily costs against `CostProtectionRule`s.

---

## G. API / Server Actions
*   `POST /api/ai/generate`: Secured endpoint triggering BullMQ job.
*   `GET /api/business/context`: Retrieves pre-assembled business data for the frontend wizard.
*   `GET /api/campaigns`: Standard CRUD for Campaign Management.

---

## H. Admin Pages / Components
*Preserving existing navigation, expanding the "AI" and "Customers" menus.*
*   **Customer 360 View:** Tabs for Entitlements, Usage, Campaign History, and Overrides.
*   **Model/Provider Config:** UI to assign Modalities and Capabilities to Models.
*   **Routing Config:** UI mapping Features to Quality Tiers and Models.
*   **Cost Protection Config:** Form to set Daily/Monthly cost alerts or hard blocks.

---

## I. Customer Pages / Components
*Expanding the dashboard, completely abstracting AI internals.*
*   **AI Marketing Hub:** `apps/web/src/app/(dashboard)/marketing/page.tsx`
*   **Brand Intelligence:** Step-by-step unforced wizard for business profile entry.
*   **Campaign Manager:** Unified interface supporting Festival, Hiring, Offers, and Showcase modes.
*   **Content Calendar:** Visual schedule of generated variants.
*   *Note: No provider, token, or API key references will be visible.*

---

## J. Authorization Rules
*   **Admin App:** Strict enforcement of existing `ADMIN` roles for all configuration.
*   **Web Portal:** Strict `workspaceId` matching on all queries. Users can only generate features if their workspace has the requisite `Entitlement`.
*   **Overrides:** Only Admins can write `WorkspaceAIOverride`.

---

## K. Routing Algorithm
*Enforced in exact order:*
1.  **Workspace Isolation Check**
2.  **Entitlement Validation** (Block if false/exhausted)
3.  **Feature Validation** (Exists?)
4.  **Required Capability Validation** (What does this feature need?)
5.  **Workspace AI Override** (Explicit routing jump)
6.  **Routing Policy Lookup** (Matches Feature + Tier)
7.  **Quality Tier Lookup**
8.  **Capability Matrix Validation** (Does Model match Capability?)
9.  **Primary AI Model Selection**
10. **Fallback Model Selection** (On Primary failure)
11. **AI Provider Execution**

---

## L. Entitlement Algorithm
1.  Lookup `featureKey` in active `PlanEntitlement` for the Workspace's `Plan`.
2.  If boolean check, return `hasAccess`.
3.  If quota check, check `Credits/Usage` consumed vs `limit`. Return `hasAccess`.

---

## M. Credit Reservation/Settlement Algorithm
1.  **Request:** User clicks generate.
2.  **Check:** `Entitlement` and `Credit Availability` validated.
3.  **Reserve:** Create `CreditTransaction` marked `PENDING_RESERVE`.
4.  **Generation:** Job executed.
5.  **Success:** `CreditTransaction` updated to `SETTLED`.
6.  **Failure (Provider/Worker/Timeout):** `CreditTransaction` marked `REFUNDED` or `RELEASED`.

---

## N. Cost Protection Algorithm
1.  **Configurable Rules:** Define thresholds (e.g. `DAILY_WORKSPACE_LIMIT`, `$50`).
2.  **Pre-flight Check:** On generate request, check if current day's cost > `$50`.
3.  **Action Eval:** If threshold breached, execute rule action (`WARN`, `ALLOW`, `BLOCK`, `DOWNGRADE_TIER`).
4.  **Enforcement:** Halt or re-route routing engine accordingly.

---

## O. BusinessContextService Behavior
*   Automatically called by the routing engine before passing data to the LLM.
*   Fetches `BrandProfile`, `BrandVoice`, `Products`, and `Assets` linked to the workspace.
*   Constructs a highly structured JSON or markdown context payload.
*   Operates gracefully with partial data (does not force customer to fill out everything).

---

## P. Campaign / Content Architecture
*   **Campaign:** The logical parent (e.g. "Diwali 2026"). Holds objectives.
*   **ContentItem:** The conceptual output (e.g. "Main Poster").
*   **PlatformVariant:** The specific instantiation (e.g. "Instagram post with #Diwali hashtags").

---

## Q. AIGenerationRecord Design
*Authoritative operational and cost audit log.*
*   `workspaceId`, `featureKey`, `modelId`, `providerId`, `qualityTierId`, `promptVersionId`.
*   `status` (PENDING/SUCCESS/FAILED), `failureReason`.
*   `estimatedProviderCost`, `actualProviderCost` (from headers), `customerCreditsConsumed`.
*   `latencyMs`, `createdAt`, `completedAt`.

---

## R. Testing Strategy
*   **Unit:** Validate `RoutingServiceV2` matrix matching (ensure it throws on Capability mismatch).
*   **Integration:** Validate `CreditService` state machine (Reserve -> Settle -> Refund) using mock databases.
*   **E2E:** Trigger Campaign generation with a mock LLM provider, verify `AIGenerationRecord` and UI state changes.

---

## S. Feature-Flag Rollout
*   Use existing `FeatureFlag` table.
*   Create `PHASE_2_UI` and `V2_ROUTING_ENGINE` flags.
*   Enable selectively per `workspaceId` during QA.

---

## T. Rollback Strategy
*   Toggle `V2_ROUTING_ENGINE` flag to `false`.
*   Code falls back to `routing.service.ts` (V1).
*   No data is lost as V2 tables operate in parallel and do not corrupt V1 columns.

---

## U. Phase-by-Phase Implementation Order
1.  **Phase 2A:** Schema migration, EntitlementService, RoutingEngineV2, Credit state machine, AIGenerationRecord.
2.  **Phase 2B:** BusinessContextService, CRUD APIs for Brand/Products.
3.  **Phase 2C:** Campaign/ContentItem definitions, scheduling foundation.
4.  **Phase 2D:** CostProtection rules, aggregation workers, Admin Billing UI.
5.  **Phase 2E:** Customer Web Portal AI Marketing UX, Customer 360 Admin UI.

*(I have inspected the codebase and Prisma schema. No proposed files or models conflict with existing architecture. No destructive operations will occur.)*

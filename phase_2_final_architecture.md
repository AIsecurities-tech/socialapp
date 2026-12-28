# SocialApp — Phase 2 Final Architecture Refinement

This document serves as the implementation-ready architecture for Phase 2 of SocialApp, aligning all 28 requirements into a cohesive, non-destructive, extensible system. 

---

## 1. Final Architecture Diagram
```mermaid
flowchart TD
    subgraph Admin Control Plane
        A_Providers[AI Providers]
        A_Models[AI Models]
        A_Caps[Capability Matrix]
        A_Tiers[Quality Tiers]
        A_Policy[Routing Policies]
        A_Entitlements[Entitlements]
        A_Prompts[Prompt Templates]
    end

    subgraph Customer UX
        C_Brand[Brand Intelligence]
        C_Campaign[Marketing Campaigns]
        C_Content[Content Calendar]
    end

    subgraph Business Context Pipeline
        B_Profile[Brand Profile]
        B_Assets[Brand Assets]
        B_Products[Products/Services]
        B_Audience[Audience Profile]
        BCS{BusinessContextService}
    end

    subgraph Routing Engine V2
        R_Entitle[Entitlement Check]
        R_Override[Workspace Override]
        R_Policy[Feature Policy Lookup]
        R_Tier[Quality Tier Resolution]
        R_Matrix[Capability Matrix Validation]
        R_Model[Model Selection]
        R_Provider[Provider Execution]
    end

    C_Campaign --> R_Entitle
    C_Brand --> B_Profile
    B_Profile --> BCS
    B_Assets --> BCS
    B_Products --> BCS
    B_Audience --> BCS
    BCS --> R_Provider

    A_Entitlements -.-> R_Entitle
    A_Policy -.-> R_Policy
    A_Tiers -.-> R_Tier
    A_Models -.-> R_Model
    A_Providers -.-> R_Provider
```

---

## 2. Final Entity / Model List
### AI Core
*   `Feature` (Logical feature, e.g. `marketing.festival.create`)
*   `Capability` (Technical requirement, e.g. `image_generation`)
*   `FeatureCapability` (Join table for Feature -> Required Capabilities)
*   `Entitlement` & `PlanEntitlement`
*   `QualityTier`
*   `RoutingPolicy`
*   `WorkspaceAIOverride`
*   `AIModel`
*   `AIProvider`
*   `PromptTemplate` & `PromptVersion`
*   `AIGenerationRecord`

### Marketing & Business Core
*   `BrandProfile` & `BrandVoice` & `AudienceProfile`
*   `Product` & `Service` & `Offer`
*   `BrandAsset`
*   `Campaign` (Parent)
*   `ContentItem` (Child of Campaign)
*   `PlatformVariant` (Platform specific execution)

### Cost & Billing Core
*   `Usage` (Telemetry)
*   `CreditTransaction` (Authoritative ledger)
*   `CostProtectionRule` (Soft/hard limits)

---

## 3. Relationship Diagram
```mermaid
erDiagram
    Plan ||--o{ PlanEntitlement : grants
    PlanEntitlement }o--|| Entitlement : references
    
    Feature ||--o{ FeatureCapability : requires
    FeatureCapability }o--|| Capability : references
    
    RoutingPolicy }o--|| Feature : governs
    RoutingPolicy }o--|| QualityTier : uses
    RoutingPolicy }o--|| AIModel : primary
    RoutingPolicy }o--o| AIModel : fallback
    
    AIModel }o--|| AIProvider : hosted_by
    AIModel ||--o{ ModelCapability : supports
    ModelCapability }o--|| Capability : matches
    
    Campaign ||--o{ ContentItem : contains
    ContentItem ||--o{ PlatformVariant : targets
    
    AIGenerationRecord }o--|| Workspace : billed_to
    AIGenerationRecord }o--|| PromptVersion : used
```

---

## 4. Exact Prisma Schema Changes Proposed
*(Classifications: ADD = safe new table, DEPRECATE = keep but stop writing new logic against it)*

*   **ADD** `Entitlement` & `PlanEntitlement` (Replaces hardcoded plan limits)
*   **ADD** `Feature` & `Capability` & `FeatureCapability`
*   **ADD** `QualityTier` & `RoutingPolicy` & `WorkspaceAIOverride`
*   **ADD** `PromptTemplate` & `PromptVersion`
*   **ADD** `AIGenerationRecord`
*   **ADD** `CostProtectionRule`
*   **ADD** `BrandVoice`, `AudienceProfile`, `Service`, `Offer`, `BrandAsset`
*   **MODIFY** `AIModel` (Add configuration JSON, mapping to `Capability`)
*   **MODIFY** `Campaign`, `ContentItem`, `PlatformVariant` (Expand to support parent structure)
*   **DEPRECATE** `AIRoutingRule` (Do not remove until RoutingPolicy is fully migrated)
*   **DEPRECATE** Hardcoded Plan columns (`textGenLimit`, `imageGenLimit`, etc.)
*   **DEPRECATE** `BrandKnowledge` JSON blob (Transition to structured entities)

---

## 5. Existing Schema Compatibility Analysis
All proposed changes are strictly **ADDITIVE**. We will not drop the `AIRoutingRule` table or any existing `Plan` columns during Phase 2A. The existing UI and APIs will continue to read from the deprecated columns while the new application logic runs in parallel. No existing customer data will be altered or deleted.

---

## 6. Migration Plan
1.  **Additive Schema Push:** Push the new tables using standard Prisma migrations.
2.  **Compatibility Layer / Backfill:** Run a background script that copies existing `Plan` limits to the new `PlanEntitlement` table, and translates existing `AIRoutingRule`s to `RoutingPolicy`s.
3.  **Application Switch:** Deploy the new `EntitlementService` and `RoutingEngineV2`. Ensure they read from the new tables but gracefully fallback to the legacy columns if an entity is missing.
4.  **Verification:** Monitor usage and generation logs.
5.  **Clean Up:** Once V2 is verified, remove legacy code paths. Drop `AIRoutingRule` and legacy `Plan` columns in a future Phase 3 migration.

---

## 7. Routing Resolution Algorithm
1.  Input: `workspaceId`, `featureKey`.
2.  **Override Check:** Query `WorkspaceAIOverride`. If explicit `modelId` exists, return it. If explicit `qualityTierId` exists, override the Tier.
3.  **Tier Lookup:** Resolve `Plan` -> `QualityTier` for the workspace.
4.  **Policy Lookup:** Query `RoutingPolicy` matching `featureKey` + `QualityTier`.
5.  **Matrix Validation:** Retrieve required capabilities for `featureKey`. Check if `PrimaryModel` supports all capabilities. If not, fail securely.
6.  **Provider Execution:** Retrieve `AIProvider` credentials for `PrimaryModel` and execute.
7.  **Fallback:** If `ProviderError`, query `FallbackModel` and retry.
8.  **Cost Protection:** Pre-flight check against `CostProtectionRule`s. Post-flight write to `AIGenerationRecord` and `Usage`.

---

## 8. Entitlement Resolution Algorithm
1.  Input: `workspaceId`, `featureKey` (e.g. `marketing.festival.create`).
2.  Query `PlanEntitlement` for the Workspace's active plan.
3.  If found, check `limit` (if integer > 0) or boolean access.
4.  If NOT found (legacy), map `featureKey` to legacy columns (e.g. `imageGenLimit`).
5.  Return `{ hasAccess: boolean, limit: number }`.

---

## 9. Capability Matrix Design
*   `Capability`: e.g. `text_generation`, `image_generation`, `translation`, `moderation`.
*   `ModelCapability`: Join table linking an `AIModel` to multiple `Capability`s.
*   The Routing Engine enforces that the selected Model *must* possess the `Capability` required by the `Feature`.

---

## 10. Prompt Management Design
*   `PromptTemplate`: Logical container (e.g. `festival_caption_v1`).
*   `PromptVersion`: Immutable snapshot (System prompt, User template string, Variables list).
*   The API fetches the `active` `PromptVersion` dynamically. Generative tasks hydrate the variables using the `BusinessContextService`.

---

## 11. AIGenerationRecord Design
An authoritative, immutable operational log.
*   **Keys:** `id`, `workspaceId`, `userId`, `featureId`, `modelId`, `providerId`, `promptVersionId`.
*   **Data:** `inputContextRefs`, `outputMediaUrl`, `latencyMs`, `status`, `failureReason`.
*   **Costing:** `creditsConsumed`, `estimatedProviderCost`, `actualProviderCost` (from headers), `internalMargin`.

---

## 12. BusinessContextService Design
A pipeline that aggregates context progressively. It does NOT enforce mandatory fields.
1.  Load `BrandProfile` (Name, Category).
2.  Load `BrandVoice` (Tone, Keywords).
3.  Load target `AudienceProfile`.
4.  Load referenced `Product` or `Service`.
5.  Load referenced `BrandAsset`s (Logos, Reference styles).
6.  Format into a compressed, cached LLM context window.

---

## 13. Campaign / ContentItem / PlatformVariant Design
*   **Campaign:** Reusable parent (e.g., "Diwali Sale 2026"). Holds Audience, Objective.
*   **ContentItem:** Logical piece of content (e.g., "Main Promo Image").
*   **PlatformVariant:** The specific instantiation (e.g., Instagram Square + Caption A, LinkedIn Landscape + Caption B).

---

## 14. Cost and Credit Accounting Flow
1.  **Operation Check:** Deduct from Customer Credit Ledger (Immutable `CreditTransaction`).
2.  **Generation:** Execute provider request.
3.  **Telemetry:** Log `AIGenerationRecord` with `estimatedCost` and `actualCost`.
4.  **Protection:** Async worker aggregates daily cost. If it breaches a `CostProtectionRule` (e.g. "Margin < 10%"), trigger configured action (Alert, Downgrade Tier).

---

## 15. Admin Configuration Map
The Admin Panel will gain new control planes without altering the core navigation:
*   **Customers:** Adds 360-degree view (Overrides, Campaigns, Brands).
*   **AI Engine:** Manage Providers, Models, Tiers, Capabilities, Routing Policies, Prompts.
*   **Plans & Billing:** Manage Plans, Entitlements, Cost Protection Rules.

---

## 16. Customer UX Map
The Customer Web Portal introduces **AI Marketing** in the sidebar:
*   **Brand Intelligence:** Progressive forms for Voice, Assets, Products.
*   **Campaigns:** Unified hub for Festival, Hiring, Offers, Showcase.
*   **Content Calendar:** Unified view of all scheduled/published variants.
*(No provider/model terminology is exposed here.)*

---

## 17. Security / Tenant Isolation Analysis
Tenant isolation is currently application-level, scoped entirely via `workspaceId` checks in Prisma queries. 
*Rule:* Every API route and service function must validate `workspaceId` against the user's active session. API credentials for providers remain strictly server-side in `IntegrationCredential`.

---

## 18. BullMQ Job Architecture
Generations occur asynchronously.
*   `AIQueue`: Handles API request -> Provider routing -> Context hydration -> Generation.
*   UI polls or receives WebSockets for Job Status (Queued -> Generating -> Completed -> Failed).
*   Errors are caught and translated to customer-friendly statuses.

---

## 19. Failure / Fallback Behavior
1.  Primary Model times out -> Fallback Model invoked immediately.
2.  All Models fail -> Mark Job `FAILED`.
3.  Customer UI displays: "Temporarily unavailable. Please try again."
4.  Admin observability logs exact `ProviderError`.

---

## 20. Testing Strategy
*   Unit tests for `RoutingEngine` (Validating capability matrices).
*   Integration tests for `BusinessContextService` (Mocking partial DB profiles).
*   E2E tests for Customer Campaign creation without live API calls (using Mock AI Provider).

---

## 21. Rollback Strategy
If V2 Routing fails in production:
1.  Toggle Feature Flag `V2_ROUTING_ENABLED` to false.
2.  Application reverts to V1 `AIRoutingRule` and legacy Plan columns.
3.  No customer data is corrupted since V2 outputs are stored safely in decoupled tables.

---

## 22. Risks and Unresolved Decisions
*   **Context Size:** Massive `BrandAsset` references could blow up token limits. *Mitigation:* Implement basic RAG or token-counting safeguards in `BusinessContextService` before generation.
*   **Provider Cost Webhooks:** Not all providers return exact costs in headers. *Mitigation:* Rely on estimated costs updated daily via cron until a unified billing API is adopted.

# Route Integrity Audit

| Route | Existing Equivalent | Duplicate? | Functional? | Placeholder? | Keep/Merge/Remove | Reason |
|---|---|---|---|---|---|---|
| `/dashboard/notifications` | None | No | No | Yes | Removed | No backend notification API implemented. |
| `/dashboard/ai-marketing/history` | `/dashboard/content` | Yes | No | Yes | Removed | Content module serves as the functional AI history surface for users. |
| `/dashboard/ai-marketing/templates`| `/dashboard/content/creative` | Yes | No | Yes | Removed | Templates are selected dynamically during creation. |
| `/dashboard/brand/profile` | `/dashboard/brand?tab=intelligence` | Yes | No | Yes | Removed | `BrandPage` client component natively aggregates these fields. |
| `/dashboard/brand/products` | `/dashboard/brand?tab=guidelines` | Yes | No | Yes | Removed | `BrandPage` natively aggregates these lists via `knowledge`. |
| `/dashboard/brand/services` | `/dashboard/brand?tab=guidelines` | Yes | No | Yes | Removed | `BrandPage` natively aggregates these lists via `knowledge`. |
| `/dashboard/brand/offers` | `/dashboard/brand?tab=guidelines` | Yes | No | Yes | Removed | `BrandPage` natively aggregates these lists via `knowledge`. |
| `/dashboard/brand/audience` | `/dashboard/brand?tab=intelligence`| Yes | No | Yes | Removed | Target Audience is a native string parameter in `Brand`. |
| `/dashboard/create/creative` | `/dashboard/content/creative` | Yes | No | Yes | Removed | Image/Creative generation workflow already functionally exists. |
| `/dashboard/create/video` | None | No | No | Yes | Removed | Marked as unavailable in navigation rather than linking to a fake route. |
| `/dashboard/campaigns` | `/dashboard/ai-marketing/campaigns`| Yes | No | Yes | Removed | Full campaign logic resides in `ai-marketing`. |
| `/dashboard/campaigns/templates` | `/dashboard/ai-marketing/campaigns/new` | Yes | No | Yes | Removed | Creation workflow relies on `campaigns/new` presets. |
| `/dashboard/automation/new` | `/dashboard/automation` | Yes | No | Yes | Removed | Existing automation UI surface manages creation flow. |
| `/dashboard/social/connect` | `/dashboard/social` | Yes | No | Yes | Removed | Platform connection is natively managed via `/dashboard/social` layout. |

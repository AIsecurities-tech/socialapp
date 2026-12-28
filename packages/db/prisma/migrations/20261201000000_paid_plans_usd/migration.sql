-- Additive: USD list price and a status for workspaces reserved but not yet activated.
ALTER TABLE "Plan" ADD COLUMN "priceMonthlyUsdCents" INTEGER;

ALTER TYPE "SubscriptionStatus" ADD VALUE IF NOT EXISTS 'PENDING_ACTIVATION';

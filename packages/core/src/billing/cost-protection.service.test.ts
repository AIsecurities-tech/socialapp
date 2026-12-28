import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CostProtectionService } from './cost-protection.service';
import { PrismaClient } from '@prisma/client';

const prismaMock = vi.hoisted(() => ({
  costProtectionRule: { findMany: vi.fn() },
  aIGenerationRecord: { aggregate: vi.fn() }
}));

vi.mock('@prisma/client', () => {
  return {
    PrismaClient: class {
      costProtectionRule = prismaMock.costProtectionRule;
      aIGenerationRecord = prismaMock.aIGenerationRecord;
    }
  };
});

describe('CostProtectionService (Phase 2D)', () => {
  
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should ALLOW if no active rules apply', async () => {
    prismaMock.costProtectionRule.findMany.mockResolvedValue([]);
    
    const result = await CostProtectionService.evaluateCostProtection('ws_1', 'plan_1', 0.50);
    expect(result.action).toBe('ALLOW');
  });

  it('should BLOCK if monthly cost threshold is exceeded and action is BLOCK', async () => {
    prismaMock.costProtectionRule.findMany.mockResolvedValue([
      { metric: 'COST', period: 'MONTHLY', threshold: { toNumber: () => 10.0 }, action: 'BLOCK', name: 'Max Spend' }
    ]);
    prismaMock.aIGenerationRecord.aggregate.mockResolvedValue({ _sum: { actualProviderCost: 9.80 } });

    // 9.80 + 0.50 = 10.30 > 10.0 => Block
    const result = await CostProtectionService.evaluateCostProtection('ws_1', 'plan_1', 0.50);
    expect(result.action).toBe('BLOCK');
  });

  it('should DOWNGRADE_TIER if explicit rule triggered', async () => {
    prismaMock.costProtectionRule.findMany.mockResolvedValue([
      { metric: 'COST', period: 'MONTHLY', threshold: { toNumber: () => 5.0 }, action: 'DOWNGRADE_TIER', fallbackTierId: 'tier_cheap', name: 'Soft Limit' }
    ]);
    prismaMock.aIGenerationRecord.aggregate.mockResolvedValue({ _sum: { actualProviderCost: 4.80 } });

    const result = await CostProtectionService.evaluateCostProtection('ws_1', 'plan_1', 0.50);
    expect(result.action).toBe('DOWNGRADE_TIER');
    expect(result.fallbackTierId).toBe('tier_cheap');
  });

  it('should prioritize BLOCK over DOWNGRADE_TIER if multiple rules trip', async () => {
    prismaMock.costProtectionRule.findMany.mockResolvedValue([
      { metric: 'COST', period: 'MONTHLY', threshold: { toNumber: () => 5.0 }, action: 'DOWNGRADE_TIER', fallbackTierId: 'tier_cheap', name: 'Soft Limit' },
      { metric: 'COST', period: 'MONTHLY', threshold: { toNumber: () => 10.0 }, action: 'BLOCK', name: 'Hard Limit' }
    ]);
    prismaMock.aIGenerationRecord.aggregate.mockResolvedValue({ _sum: { actualProviderCost: 15.00 } });

    const result = await CostProtectionService.evaluateCostProtection('ws_1', 'plan_1', 0.50);
    expect(result.action).toBe('BLOCK');
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GenerationRecordService } from './generation-record.service';
import { PrismaClient } from '@prisma/client';

const prismaMock = vi.hoisted(() => ({
  aIGenerationRecord: { create: vi.fn(), update: vi.fn() }
}));

vi.mock('@prisma/client', () => {
  return {
    PrismaClient: class {
      aIGenerationRecord = prismaMock.aIGenerationRecord;
    }
  };
});

describe('GenerationRecordService (Phase 2D)', () => {
  
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should start a generation telemetry record in PENDING state', async () => {
    prismaMock.aIGenerationRecord.create.mockResolvedValue({ id: 'rec_1' });
    
    const result = await GenerationRecordService.startGeneration({
      workspaceId: 'ws_1',
      featureKey: 'social.post',
      estimatedProviderCost: 0.05
    });

    expect(prismaMock.aIGenerationRecord.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        workspaceId: 'ws_1',
        featureKey: 'social.post',
        status: 'PENDING',
        estimatedProviderCost: 0.05
      })
    });
  });

  it('should complete a generation record with SUCCESS and cost data', async () => {
    prismaMock.aIGenerationRecord.update.mockResolvedValue({ id: 'rec_1' });
    
    await GenerationRecordService.completeGeneration({
      recordId: 'rec_1',
      latencyMs: 1500,
      creditsConsumed: 5,
      actualProviderCost: 0.04
    });

    expect(prismaMock.aIGenerationRecord.update).toHaveBeenCalledWith({
      where: { id: 'rec_1' },
      data: expect.objectContaining({
        status: 'SUCCESS',
        latencyMs: 1500,
        creditsConsumed: 5,
        actualProviderCost: 0.04
      })
    });
  });

  it('should mark a generation as FAILED', async () => {
    prismaMock.aIGenerationRecord.update.mockResolvedValue({ id: 'rec_1' });
    
    await GenerationRecordService.failGeneration('rec_1', 'Provider timeout');

    expect(prismaMock.aIGenerationRecord.update).toHaveBeenCalledWith({
      where: { id: 'rec_1' },
      data: expect.objectContaining({
        status: 'FAILED',
        failureReason: 'Provider timeout'
      })
    });
  });
});

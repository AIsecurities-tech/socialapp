import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RoutingServiceV2 } from '../../ai/routing.service.v2';
import { CostProtectionService } from '../../billing/cost-protection.service';
import { CreditService } from '../../credits/credit.service';
import { GenerationRecordService } from '../../telemetry/generation-record.service';
import { getAdapter } from '../../ai/provider.registry';
import { startImageGenerationWorker } from './image-generation.worker';

vi.mock('../../ai/routing.service.v2', () => ({ RoutingServiceV2: { resolveRoute: vi.fn() } }));
vi.mock('../../billing/cost-protection.service', () => ({ CostProtectionService: { evaluateCostProtection: vi.fn() } }));
vi.mock('../../credits/credit.service', () => ({ CreditService: { reserveCredits: vi.fn(), settleReservation: vi.fn(), refundReservation: vi.fn() } }));
vi.mock('../../telemetry/generation-record.service', () => ({ GenerationRecordService: { startGeneration: vi.fn(), completeGeneration: vi.fn(), failGeneration: vi.fn() } }));
vi.mock('../../ai/provider.registry', () => ({ getAdapter: vi.fn() }));
vi.mock('../../business/business-context.service', () => ({ BusinessContextService: { getContextString: vi.fn().mockResolvedValue('Mocked Context') } }));

const prismaMock = vi.hoisted(() => ({
  subscription: { findUnique: vi.fn() },
  aIModel: { findUnique: vi.fn() },
  media: { create: vi.fn() },
  post: { update: vi.fn() },
  job: { upsert: vi.fn() }
}));

vi.mock('@socialapp/db', () => ({
  Prisma: {},
  prisma: {
    subscription: prismaMock.subscription,
    aIModel: prismaMock.aIModel,
    media: prismaMock.media,
    post: prismaMock.post,
    job: prismaMock.job,
    $transaction: vi.fn(async (args) => Promise.all(args)),
  }
}));

describe('image-generation.worker.ts (Phase 3 Integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.subscription.findUnique.mockResolvedValue({ planId: 'plan_1' });
    prismaMock.aIModel.findUnique.mockResolvedValue({ provider: { id: 'prov_1', name: 'openai' } });
    prismaMock.job.upsert.mockResolvedValue({});
    prismaMock.media.create.mockResolvedValue({});
    prismaMock.post.update.mockResolvedValue({});
  });

  const mockJob = (data: any): any => ({
    name: 'generate-image-v2',
    id: 'job_1',
    timestamp: 1234,
    attemptsMade: 1,
    opts: { attempts: 3 },
    data,
    updateData: vi.fn()
  });

  it('should resolve routing for social.image and successfully generate', async () => {
    vi.mocked(RoutingServiceV2.resolveRoute).mockResolvedValue({ primaryModelId: 'mod_1', fallbackModelId: null, tierId: 'tier_1' });
    vi.mocked(CostProtectionService.evaluateCostProtection).mockResolvedValue({ action: 'ALLOW' });
    vi.mocked(CreditService.reserveCredits).mockResolvedValue({ id: 'txn_1' } as any);
    vi.mocked(GenerationRecordService.startGeneration).mockResolvedValue({ id: 'rec_1' } as any);
    
    const mockAdapter = { generate: vi.fn().mockResolvedValue({ mediaUrl: 'https://example.com/img.png', modelUsed: 'mod_1' }) };
    vi.mocked(getAdapter).mockReturnValue(mockAdapter as any);

    const worker: any = startImageGenerationWorker();
    const processor = worker.processFn;

    await processor(mockJob({ workspaceId: 'ws_1', postId: 'post_1', platform: 'INSTAGRAM', ratio: '1:1', prompt: 'A cool shoe' }));

    expect(RoutingServiceV2.resolveRoute).toHaveBeenCalledWith('ws_1', 'social.image');
    expect(CreditService.reserveCredits).toHaveBeenCalled();
    expect(mockAdapter.generate).toHaveBeenCalledWith(expect.objectContaining({ operation: 'IMAGE_GENERATION' }));
    
    expect(GenerationRecordService.completeGeneration).toHaveBeenCalledWith(expect.objectContaining({ outputReferences: { modelUsed: 'mod_1', mediaUrl: 'https://example.com/img.png' } }));
    
    expect(prismaMock.media.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ postId: 'post_1', url: 'https://example.com/img.png' })
    }));
  });

  it('should refund credits and fail gracefully if provider throws', async () => {
    vi.mocked(RoutingServiceV2.resolveRoute).mockResolvedValue({ primaryModelId: 'mod_1', fallbackModelId: null, tierId: 'tier_1' });
    vi.mocked(CostProtectionService.evaluateCostProtection).mockResolvedValue({ action: 'ALLOW' });
    vi.mocked(CreditService.reserveCredits).mockResolvedValue({ id: 'txn_1' } as any);
    vi.mocked(GenerationRecordService.startGeneration).mockResolvedValue({ id: 'rec_1' } as any);
    
    const mockAdapter = { generate: vi.fn().mockRejectedValue(new Error('DALL-E Overloaded')) };
    vi.mocked(getAdapter).mockReturnValue(mockAdapter as any);

    const worker: any = startImageGenerationWorker();
    const processor = worker.processFn;

    await expect(processor(mockJob({ workspaceId: 'ws_1', postId: 'post_1' }))).rejects.toThrow('DALL-E Overloaded');

    expect(GenerationRecordService.failGeneration).toHaveBeenCalledWith('rec_1', 'DALL-E Overloaded');
    expect(CreditService.refundReservation).toHaveBeenCalled();
  });
});

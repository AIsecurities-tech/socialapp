import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RoutingServiceV2 } from '../../ai/routing.service.v2';
import { CostProtectionService } from '../../billing/cost-protection.service';
import { CreditService } from '../../credits/credit.service';
import { GenerationRecordService } from '../../telemetry/generation-record.service';
import { getAdapter } from '../../ai/provider.registry';

// Note: Testing the internal generateVariantV2 logic.
// We will export it for testing, or test the startAIGenerationWorker by mocking BullMQ Job.

// Mocking dependencies
vi.mock('../../ai/routing.service.v2', () => ({ RoutingServiceV2: { resolveRoute: vi.fn() } }));
vi.mock('../../billing/cost-protection.service', () => ({ CostProtectionService: { evaluateCostProtection: vi.fn() } }));
vi.mock('../../credits/credit.service', () => ({ CreditService: { reserveCredits: vi.fn(), settleReservation: vi.fn(), refundReservation: vi.fn() } }));
vi.mock('../../telemetry/generation-record.service', () => ({ GenerationRecordService: { startGeneration: vi.fn(), completeGeneration: vi.fn(), failGeneration: vi.fn() } }));
vi.mock('../../ai/provider.registry', () => ({ getAdapter: vi.fn() }));

const prismaMock = vi.hoisted(() => ({
  subscription: { findUnique: vi.fn() },
  aIModel: { findUnique: vi.fn() },
  postVariant: { update: vi.fn(), findUnique: vi.fn() },
  post: { update: vi.fn() },
  job: { upsert: vi.fn() }
}));

vi.mock('@socialapp/db', () => ({
  Prisma: {},
  prisma: {
    subscription: prismaMock.subscription,
    aIModel: prismaMock.aIModel,
    postVariant: prismaMock.postVariant,
    post: prismaMock.post,
    job: prismaMock.job,
  }
}));

// We'll import the worker after mocks are set up
import { startAIGenerationWorker } from './ai-generation.worker';

describe('ai-generation.worker.ts (Phase 2 Integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.subscription.findUnique.mockResolvedValue({ planId: 'plan_1' });
    prismaMock.aIModel.findUnique.mockResolvedValue({ provider: { id: 'prov_1', name: 'openai' } });
    prismaMock.job.upsert.mockResolvedValue({});
    prismaMock.postVariant.update.mockResolvedValue({});
    prismaMock.postVariant.findUnique.mockResolvedValue({ postId: 'post_1' });
    prismaMock.post.update.mockResolvedValue({});
  });

  const mockJob = (data: any): any => ({
    name: 'generate-variant',
    id: 'job_1',
    timestamp: 1234,
    attemptsMade: 1,
    opts: { attempts: 3 },
    data,
    updateData: vi.fn()
  });

  it('should successfully execute generation, settle credits, and complete telemetry', async () => {
    // 1. Mocks for Success Path
    vi.mocked(RoutingServiceV2.resolveRoute).mockResolvedValue({ primaryModelId: 'mod_1', fallbackModelId: null, tierId: 'tier_1' });
    vi.mocked(CostProtectionService.evaluateCostProtection).mockResolvedValue({ action: 'ALLOW' });
    vi.mocked(CreditService.reserveCredits).mockResolvedValue({ id: 'txn_1' } as any);
    vi.mocked(GenerationRecordService.startGeneration).mockResolvedValue({ id: 'rec_1' } as any);
    
    const mockAdapter = { generate: vi.fn().mockResolvedValue({ content: 'Hello #world', modelUsed: 'mod_1', tokensUsed: 10 }) };
    vi.mocked(getAdapter).mockReturnValue(mockAdapter as any);

    // 2. We extract generateVariantV2 indirectly by firing the BullMQ job callback 
    const worker: any = startAIGenerationWorker();
    const processor = worker.processFn;

    await processor(mockJob({ workspaceId: 'ws_1', variantId: 'var_1', platform: 'TWITTER', systemPrompt: 'System', moduleType: 'FESTIVAL' }));

    // 3. Assertions
    expect(RoutingServiceV2.resolveRoute).toHaveBeenCalledWith('ws_1', 'social.festival');
    expect(CreditService.reserveCredits).toHaveBeenCalled();
    expect(GenerationRecordService.startGeneration).toHaveBeenCalledWith(expect.objectContaining({ routingDecision: 'PRIMARY', providerId: 'prov_1' }));
    
    expect(mockAdapter.generate).toHaveBeenCalledWith(expect.objectContaining({ operation: 'TEXT_GENERATION' }));
    
    expect(GenerationRecordService.completeGeneration).toHaveBeenCalledWith(expect.objectContaining({ recordId: 'rec_1', creditsConsumed: 1 }));
    expect(CreditService.settleReservation).toHaveBeenCalledWith('txn_1', 0.02, 1);
    
    expect(prismaMock.postVariant.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'var_1' },
      data: expect.objectContaining({ hashtags: ['#world'] })
    }));
  });

  it('should refund credits and mark telemetry FAILED on provider error', async () => {
    // 1. Mocks for Failure Path
    vi.mocked(RoutingServiceV2.resolveRoute).mockResolvedValue({ primaryModelId: 'mod_1', fallbackModelId: null, tierId: 'tier_1' });
    vi.mocked(CostProtectionService.evaluateCostProtection).mockResolvedValue({ action: 'ALLOW' });
    vi.mocked(CreditService.reserveCredits).mockResolvedValue({ id: 'txn_1' } as any);
    vi.mocked(GenerationRecordService.startGeneration).mockResolvedValue({ id: 'rec_1' } as any);
    
    const mockAdapter = { generate: vi.fn().mockRejectedValue(new Error('Provider Timeout')) };
    vi.mocked(getAdapter).mockReturnValue(mockAdapter as any);

    const worker: any = startAIGenerationWorker();
    const processor = worker.processFn;

    // 2. Expect the error to be thrown (so BullMQ retries it)
    await expect(processor(mockJob({ workspaceId: 'ws_1', moduleType: 'FESTIVAL' }))).rejects.toThrow('Provider Timeout');

    // 3. Telemetry and Credit Reversal
    expect(GenerationRecordService.failGeneration).toHaveBeenCalledWith('rec_1', 'Provider Timeout');
    expect(CreditService.refundReservation).toHaveBeenCalledWith('txn_1', expect.stringContaining('Provider error'));
  });

  it('should not consume provider or telemetry if Cost Protection BLOCKS', async () => {
    vi.mocked(RoutingServiceV2.resolveRoute).mockResolvedValue({ primaryModelId: 'mod_1', fallbackModelId: null, tierId: 'tier_1' });
    vi.mocked(CostProtectionService.evaluateCostProtection).mockResolvedValue({ action: 'BLOCK', reason: 'Threshold' });
    
    const worker: any = startAIGenerationWorker();
    const processor = worker.processFn;

    await expect(processor(mockJob({ workspaceId: 'ws_1', moduleType: 'FESTIVAL' }))).rejects.toThrow('COST_PROTECTION_BLOCK');

    expect(CreditService.reserveCredits).not.toHaveBeenCalled();
    expect(GenerationRecordService.startGeneration).not.toHaveBeenCalled();
    expect(getAdapter).not.toHaveBeenCalled();
  });
});

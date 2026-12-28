import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CampaignService } from './campaign.service';
import { PrismaClient } from '@prisma/client';
import { BusinessContextService } from '../business/business-context.service';
import { aiGenerationQueue } from '../queue/queues';

const prismaMock = vi.hoisted(() => ({
  campaign: { create: vi.fn() },
  post: { create: vi.fn() },
  postVariant: { create: vi.fn() },
  promptTemplate: { findUnique: vi.fn() }
}));

vi.mock('@prisma/client', () => {
  return {
    PrismaClient: class {
      campaign = prismaMock.campaign;
      post = prismaMock.post;
      postVariant = prismaMock.postVariant;
      promptTemplate = prismaMock.promptTemplate;
    }
  };
});

vi.mock('../business/business-context.service', () => ({
  BusinessContextService: {
    getContextString: vi.fn()
  }
}));

vi.mock('../queue/queues', () => ({
  aiGenerationQueue: {
    add: vi.fn()
  }
}));

describe('CampaignService (Phase 2C)', () => {
  
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create Campaign -> Post -> PostVariant hierarchy and queue generation', async () => {
    vi.mocked(BusinessContextService.getContextString).mockResolvedValue('[BUSINESS CONTEXT] Acme');
    
    prismaMock.campaign.create.mockResolvedValue({ id: 'camp_1' });
    prismaMock.post.create.mockResolvedValue({ id: 'post_1' });
    prismaMock.postVariant.create.mockResolvedValue({ id: 'variant_1' });

    const result = await CampaignService.createCampaign({
      workspaceId: 'ws_1',
      brandId: 'brand_1',
      name: 'Summer Hiring',
      moduleType: 'HIRING',
      inputs: { role: 'Software Engineer' },
      platforms: ['LINKEDIN', 'X']
    });

    // 1. Business Context was fetched
    expect(BusinessContextService.getContextString).toHaveBeenCalledWith('ws_1');

    // 2. Campaign Created
    expect(prismaMock.campaign.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ name: 'Summer Hiring', brandId: 'brand_1' })
    });

    // 3. Post (ContentItem) created with correct mapped type
    expect(prismaMock.post.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ campaignId: 'camp_1', contentType: 'ANNOUNCEMENT' })
    });

    // 4. PlatformVariants created
    expect(prismaMock.postVariant.create).toHaveBeenCalledTimes(2);

    // 5. Queued for AI Generation with Business Context injected
    expect(aiGenerationQueue.add).toHaveBeenCalledTimes(2);
    expect(aiGenerationQueue.add).toHaveBeenCalledWith("generate-variant", expect.objectContaining({
      platform: 'LINKEDIN',
      systemPrompt: expect.stringContaining('[BUSINESS CONTEXT] Acme')
    }));
    expect(aiGenerationQueue.add).toHaveBeenCalledWith("generate-variant", expect.objectContaining({
      systemPrompt: expect.stringContaining('15+ highly relevant hashtags')
    }));
  });
});

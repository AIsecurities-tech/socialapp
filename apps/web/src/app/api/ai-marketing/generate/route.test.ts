import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { CampaignService } from '@socialapp/core/src/campaigns/campaign.service';
import { assertSufficientCredits } from '@socialapp/core';
import { requireWorkspaceContext } from '@/lib/api-auth';

// Mock dependencies
vi.mock('@socialapp/core/src/campaigns/campaign.service', () => ({
  CampaignService: { createCampaign: vi.fn() }
}));
vi.mock('@socialapp/core', () => ({
  assertSufficientCredits: vi.fn()
}));
vi.mock('@/lib/api-auth', () => ({
  requireWorkspaceContext: vi.fn(),
  apiAccessErrorResponse: vi.fn().mockReturnValue(null)
}));

describe('POST /api/ai-marketing/generate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireWorkspaceContext).mockResolvedValue({ workspaceId: 'ws_1', brandId: 'brand_1' } as any);
    vi.mocked(assertSufficientCredits).mockResolvedValue(undefined);
  });

  const mockRequest = (body: any) => {
    return {
      json: async () => body
    } as Request;
  };

  it('should successfully create a CREATE_POST campaign', async () => {
    vi.mocked(CampaignService.createCampaign).mockResolvedValue({ id: 'camp_1' } as any);

    const req = mockRequest({
      name: 'Post: Summer vibes',
      goal: 'Engagement',
      moduleType: 'CREATE_POST',
      inputs: { topic: 'Summer' },
      platforms: ['TWITTER']
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(CampaignService.createCampaign).toHaveBeenCalledWith(expect.objectContaining({
      workspaceId: 'ws_1',
      brandId: 'brand_1',
      moduleType: 'CREATE_POST',
      platforms: ['TWITTER']
    }));
  });

  it('should successfully create a FESTIVAL campaign', async () => {
    vi.mocked(CampaignService.createCampaign).mockResolvedValue({ id: 'camp_2' } as any);

    const req = mockRequest({
      name: 'Festival: Diwali',
      goal: 'Sales',
      moduleType: 'FESTIVAL',
      inputs: { festivalName: 'Diwali' },
      platforms: ['INSTAGRAM']
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(CampaignService.createCampaign).toHaveBeenCalledWith(expect.objectContaining({
      moduleType: 'FESTIVAL',
      inputs: { festivalName: 'Diwali' }
    }));
  });

  it('should return 402 if credits are exhausted', async () => {
    const error = new Error('Insufficient credits');
    error.name = 'InsufficientCreditsError';
    vi.mocked(assertSufficientCredits).mockRejectedValue(error);

    const req = mockRequest({ moduleType: 'HIRING' });
    const res = await POST(req);
    
    expect(res.status).toBe(402);
    const json = await res.json();
    expect(json.error).toBe('Insufficient credits');
  });

  it('should support HIRING, PRODUCT, and OFFER modules', async () => {
    const modules = ['HIRING', 'PRODUCT', 'OFFER'];
    
    for (const mod of modules) {
      const req = mockRequest({ moduleType: mod, inputs: {} });
      const res = await POST(req);
      expect(res.status).toBe(200);
      expect(CampaignService.createCampaign).toHaveBeenCalledWith(expect.objectContaining({ moduleType: mod }));
    }
  });
});

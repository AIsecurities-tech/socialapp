import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BusinessContextService } from './business-context.service';
import { PrismaClient } from '@prisma/client';

const prismaMock = vi.hoisted(() => ({
  brand: {
    findFirst: vi.fn(),
  },
}));

vi.mock('@prisma/client', () => {
  return {
    PrismaClient: class {
      brand = prismaMock.brand;
    }
  };
});

describe('BusinessContextService', () => {
  
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return a fallback context if no brand exists (Partial Data Tolerance)', async () => {
    prismaMock.brand.findFirst.mockResolvedValue(null);
    
    const ctx = await BusinessContextService.getContext('workspace_123');
    
    expect(ctx.businessProfile.name).toBe("Unnamed Business");
    expect(ctx.products).toEqual([]);
    expect(ctx.assets.logos).toEqual([]);
    expect(prismaMock.brand.findFirst).toHaveBeenCalledWith({
      where: { workspaceId: 'workspace_123' },
      include: expect.any(Object)
    });
  });

  it('should successfully map legacy Brand and BrandKnowledge to a unified canonical context', async () => {
    prismaMock.brand.findFirst.mockResolvedValue({
      id: 'brand_123',
      workspaceId: 'workspace_123',
      name: 'Acme Corp',
      industry: 'Software',
      tone: 'Professional but friendly',
      targetAudience: 'Small businesses',
      knowledge: {
        wordsToUse: ['synergy', 'growth'],
        services: [{ name: 'SaaS Platform' }]
      },
      products: [
        { name: 'Acme Pro', price: 99.99, currency: 'USD' }
      ],
      assets: [
        { type: 'logo', url: 'https://example.com/logo.png' }
      ],
      socialAccounts: [
        { platform: 'LINKEDIN', status: 'CONNECTED' },
        { platform: 'X', status: 'ERROR' } // Should not map ERROR platforms
      ]
    });

    const ctx = await BusinessContextService.getContext('workspace_123');

    expect(ctx.businessProfile.name).toBe('Acme Corp');
    expect(ctx.businessProfile.industry).toBe('Software');
    expect(ctx.brandIdentity.tone).toBe('Professional but friendly');
    expect(ctx.brandIdentity.wordsToUse).toContain('growth');
    expect(ctx.audience.targetAudience).toBe('Small businesses');
    
    expect(ctx.products).toHaveLength(1);
    expect(ctx.products[0].name).toBe('Acme Pro');
    expect(ctx.services).toHaveLength(1);
    
    expect(ctx.assets.logos).toContain('https://example.com/logo.png');
    
    expect(ctx.socialPreferences.platforms).toContain('LINKEDIN');
    expect(ctx.socialPreferences.platforms).not.toContain('X');
  });

  it('should enforce strict workspace isolation (passes correct ID)', async () => {
    prismaMock.brand.findFirst.mockResolvedValue(null);
    await BusinessContextService.getContext('isolated_tenant_456');
    
    expect(prismaMock.brand.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workspaceId: 'isolated_tenant_456' }
      })
    );
  });

  it('should generate a formatted string for LLM injection without crashing on missing data', async () => {
    prismaMock.brand.findFirst.mockResolvedValue({
      id: 'brand_123',
      name: 'Partial Brand',
      knowledge: null,
      products: [],
      assets: [],
      socialAccounts: []
    });

    const str = await BusinessContextService.getContextString('workspace_123');
    expect(str).toContain('Name: Partial Brand');
    expect(str).not.toContain('TARGET AUDIENCE'); // Missing data should omit the section gracefully
  });
});

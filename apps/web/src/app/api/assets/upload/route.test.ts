import { expect, test, describe, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { prisma } from '@socialapp/db';
import { StorageService } from '@socialapp/core/src/storage/storage.service';

vi.mock('@/lib/api-auth', () => ({
  requireWorkspaceContext: vi.fn().mockResolvedValue({ workspaceId: 'ws_test' }),
  apiAccessErrorResponse: vi.fn().mockReturnValue(null),
}));

vi.mock('@socialapp/core/src/storage/storage.service', () => ({
  StorageService: {
    upload: vi.fn().mockResolvedValue('https://mock-storage.local/key'),
    getPresignedUrl: vi.fn().mockResolvedValue('https://mock-storage.local/signed-key'),
  }
}));

describe('Asset Upload API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('should enforce workspace isolation and reject if brand not found', async () => {
    vi.spyOn(prisma.brand, 'findFirst').mockResolvedValueOnce(null);

    const formData = new FormData();
    formData.append('file', new File(['mock content'], 'test.png', { type: 'image/png' }));
    formData.append('type', 'logo');

    const req = new Request('http://localhost/api/assets/upload', {
      method: 'POST',
      body: formData,
    });

    const res = await POST(req);
    const json = await res.json();
    
    expect(res.status).toBe(404);
    expect(json.error).toBe('Brand not found');
  });

  test('should validate file sizes', async () => {
    vi.spyOn(prisma.brand, 'findFirst').mockResolvedValueOnce({ id: 'brand_test', workspaceId: 'ws_test' } as any);

    const formData = new FormData();
    // mock a file larger than 5MB
    const largeContent = new Uint8Array(6 * 1024 * 1024);
    formData.append('file', new File([largeContent], 'large.png', { type: 'image/png' }));
    formData.append('type', 'logo');

    const req = new Request('http://localhost/api/assets/upload', {
      method: 'POST',
      body: formData,
    });

    const res = await POST(req);
    const json = await res.json();
    
    expect(res.status).toBe(400);
    expect(json.error).toContain('File too large');
  });

  test('should persist BrandAsset and use StorageService', async () => {
    vi.spyOn(prisma.brand, 'findFirst').mockResolvedValueOnce({ id: 'brand_test', workspaceId: 'ws_test' } as any);
    
    const mockAsset = { id: 'asset_1', brandId: 'brand_test', type: 'logo', url: 'workspaces/ws_test/brands/brand_test/logos/mock-uuid.png' };
    vi.spyOn(prisma.brandAsset, 'create').mockResolvedValueOnce(mockAsset as any);

    const formData = new FormData();
    formData.append('file', new File(['mock'], 'test.png', { type: 'image/png' }));
    formData.append('type', 'logo');

    const req = new Request('http://localhost/api/assets/upload', {
      method: 'POST',
      body: formData,
    });

    const res = await POST(req);
    const json = await res.json();
    
    expect(res.status).toBe(200);
    expect(json.asset.id).toBe('asset_1');
    expect(json.asset.displayUrl).toBe('https://mock-storage.local/signed-key');
    expect(StorageService.upload).toHaveBeenCalled();
  });
});

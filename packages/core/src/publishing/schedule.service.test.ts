import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ScheduleService } from './schedule.service';
import { publishingQueue } from '../queue/queues';

const prismaMock = vi.hoisted(() => ({
  postVariant: { findUniqueOrThrow: vi.fn() },
  post: { update: vi.fn() }
}));

vi.mock('@socialapp/db', () => ({
  prisma: {
    postVariant: prismaMock.postVariant,
    post: prismaMock.post
  }
}));

vi.mock('../queue/queues', () => ({
  publishingQueue: {
    add: vi.fn(),
    getJob: vi.fn()
  }
}));

describe('ScheduleService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should successfully schedule a variant', async () => {
    prismaMock.postVariant.findUniqueOrThrow.mockResolvedValue({
      id: 'var_1',
      postId: 'post_1',
      post: { status: 'REVIEW', brand: { workspaceId: 'ws_1' } }
    });

    vi.mocked(publishingQueue.getJob).mockResolvedValue(undefined);

    const futureDate = new Date(Date.now() + 10000);
    await ScheduleService.scheduleVariant('ws_1', 'var_1', futureDate);

    expect(prismaMock.post.update).toHaveBeenCalledWith({
      where: { id: 'post_1' },
      data: { status: 'SCHEDULED', scheduledAt: futureDate }
    });

    expect(publishingQueue.add).toHaveBeenCalledWith(
      'publish-variant',
      { postVariantId: 'var_1' },
      expect.objectContaining({ jobId: 'publish-var_1' })
    );
  });

  it('should throw UNAUTHORIZED_WORKSPACE if workspace does not match', async () => {
    prismaMock.postVariant.findUniqueOrThrow.mockResolvedValue({
      post: { brand: { workspaceId: 'ws_2' } }
    });

    await expect(ScheduleService.scheduleVariant('ws_1', 'var_1', new Date())).rejects.toThrow('UNAUTHORIZED_WORKSPACE');
  });

  it('should replace an existing delayed job to prevent duplicates', async () => {
    prismaMock.postVariant.findUniqueOrThrow.mockResolvedValue({
      id: 'var_1',
      postId: 'post_1',
      post: { status: 'REVIEW', brand: { workspaceId: 'ws_1' } }
    });

    const mockRemove = vi.fn();
    vi.mocked(publishingQueue.getJob).mockResolvedValue({
      getState: vi.fn().mockResolvedValue('delayed'),
      remove: mockRemove
    } as any);

    await ScheduleService.scheduleVariant('ws_1', 'var_1', new Date(Date.now() + 10000));
    expect(mockRemove).toHaveBeenCalled();
    expect(publishingQueue.add).toHaveBeenCalled();
  });

  it('should cancel a scheduled job successfully', async () => {
    prismaMock.postVariant.findUniqueOrThrow.mockResolvedValue({
      id: 'var_1',
      postId: 'post_1',
      post: { status: 'SCHEDULED', brand: { workspaceId: 'ws_1' } }
    });

    const mockRemove = vi.fn();
    vi.mocked(publishingQueue.getJob).mockResolvedValue({
      getState: vi.fn().mockResolvedValue('delayed'),
      remove: mockRemove
    } as any);

    await ScheduleService.cancelSchedule('ws_1', 'var_1');
    
    expect(mockRemove).toHaveBeenCalled();
    expect(prismaMock.post.update).toHaveBeenCalledWith({
      where: { id: 'post_1' },
      data: { status: 'REVIEW', scheduledAt: null }
    });
  });

  it('should reject scheduledAt times in the past', async () => {
    prismaMock.postVariant.findUniqueOrThrow.mockResolvedValue({
      id: 'var_1',
      postId: 'post_1',
      post: { status: 'REVIEW', brand: { workspaceId: 'ws_1' } }
    });

    const pastDate = new Date(Date.now() - 3600000); // 1 hour ago
    await expect(ScheduleService.scheduleVariant('ws_1', 'var_1', pastDate)).rejects.toThrow('CANNOT_SCHEDULE_IN_PAST');
  });
});

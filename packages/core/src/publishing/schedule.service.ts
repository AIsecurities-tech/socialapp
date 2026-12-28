import { prisma } from "@socialapp/db";
import { publishingQueue } from "../queue/queues";

export class ScheduleService {
  /**
   * Schedules a post variant to be published at a specific time.
   * Ensures idempotency and prevents duplicate publication jobs.
   */
  static async scheduleVariant(workspaceId: string, postVariantId: string, scheduledAt: Date) {
    // 1. Verify workspace isolation and current status
    const variant = await prisma.postVariant.findUniqueOrThrow({
      where: { id: postVariantId },
      include: {
        post: { include: { brand: true } }
      }
    });

    if (variant.post.brand.workspaceId !== workspaceId) {
      throw new Error("UNAUTHORIZED_WORKSPACE");
    }

    if (variant.post.status === "PUBLISHED" || variant.post.status === "PUBLISHING") {
      throw new Error("CANNOT_SCHEDULE_ALREADY_PUBLISHED");
    }

    // 2. Validate time
    const delay = scheduledAt.getTime() - Date.now();
    if (delay < -60000) {
      throw new Error("CANNOT_SCHEDULE_IN_PAST");
    }

    // 3. Cancel any existing job for this variant
    await this.cancelJobIfExists(postVariantId);

    // 4. Update DB state
    await prisma.post.update({
      where: { id: variant.postId },
      data: {
        status: "SCHEDULED",
        scheduledAt,
      }
    });

    // 5. Enqueue with a deterministic Job ID to prevent duplicates
    await publishingQueue.add(
      "publish-variant",
      { postVariantId },
      { 
        jobId: `publish-${postVariantId}`,
        delay: Math.max(0, delay) 
      }
    );

    return true;
  }

  /**
   * Cancels a scheduled publication if it has not yet started.
   */
  static async cancelSchedule(workspaceId: string, postVariantId: string) {
    const variant = await prisma.postVariant.findUniqueOrThrow({
      where: { id: postVariantId },
      include: { post: { include: { brand: true } } }
    });

    if (variant.post.brand.workspaceId !== workspaceId) {
      throw new Error("UNAUTHORIZED_WORKSPACE");
    }

    const job = await publishingQueue.getJob(`publish-${postVariantId}`);
    if (job) {
      const state = await job.getState();
      if (state === "active" || state === "completed") {
         throw new Error(`CANNOT_CANCEL_JOB_IN_STATE_${state.toUpperCase()}`);
      }
      await job.remove();
    }

    await prisma.post.update({
      where: { id: variant.postId },
      data: {
        status: "REVIEW",
        scheduledAt: null,
      }
    });

    return true;
  }

  private static async cancelJobIfExists(postVariantId: string) {
    const jobId = `publish-${postVariantId}`;
    const job = await publishingQueue.getJob(jobId);
    if (job) {
      const state = await job.getState();
      if (state === "delayed" || state === "waiting") {
        await job.remove();
      }
    }
  }
}

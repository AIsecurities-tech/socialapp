import { Worker, Job } from "bullmq";
import { prisma } from "@socialapp/db";
import { redis } from "../../redis";
import { QUEUE_NAMES } from "../queues";
import { getPublisher } from "../../publishing/publisher.registry";
import { logger } from "../../telemetry/logger";

export interface PublishJobPayload {
  postVariantId: string;
}

export function startPublishingWorker() {
  return new Worker<PublishJobPayload>(
    QUEUE_NAMES.PUBLISHING,
    async (job: Job<PublishJobPayload>) => {
      const variant = await prisma.postVariant.findUniqueOrThrow({
        where: { id: job.data.postVariantId },
        include: { post: { include: { media: true } }, socialAccount: true },
      });

      logger.info("publishing_worker_started", { variantId: variant.id, postId: variant.postId, platform: variant.platform });
      await prisma.post.update({ where: { id: variant.postId }, data: { status: "PUBLISHING" } });

      try {
        const publisher = getPublisher(variant.platform);
        let accessToken = variant.socialAccount?.accessToken ?? undefined;
        if (accessToken) {
          try {
            const { decryptToken } = require("../../publishing/oauth-crypto");
            accessToken = decryptToken(accessToken);
          } catch (e: any) {
            logger.error("failed_to_decrypt_token", e, { variantId: variant.id });
            throw new Error("Failed to decrypt social access token. Connection may be invalid.");
          }
        }

        const result = await publisher.publish({
          caption: variant.caption ?? "",
          hashtags: variant.hashtags,
          mediaUrl: variant.post.media[0]?.url,
          accessToken,
        });
        if (!result.ok) throw new Error(result.error ?? "Publishing failed.");

        await prisma.post.update({ where: { id: variant.postId }, data: { status: "PUBLISHED" } });
        logger.info("publishing_worker_success", { variantId: variant.id, postId: variant.postId, platform: variant.platform });
        return result;
      } catch (error: any) {
        await prisma.post.update({ where: { id: variant.postId }, data: { status: "FAILED" } });
        logger.error("publishing_worker_failed", error, { variantId: variant.id, postId: variant.postId, platform: variant.platform });
        throw error;
      }
    },
    { connection: redis, concurrency: 3 }
  );
}

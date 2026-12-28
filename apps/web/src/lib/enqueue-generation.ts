import { randomUUID } from "node:crypto";
import { ContentType, Prisma, prisma } from "@socialapp/db";
import {
  aiGenerationQueue,
  imageGenerationQueue,
  QUEUE_NAMES,
  type GenerateImageJobPayload,
  type GeneratePostJobPayload,
} from "@socialapp/core";

export class QueueUnavailableError extends Error {
  constructor() {
    super("Content generation is temporarily unavailable. Try again shortly.");
    this.name = "QueueUnavailableError";
  }
}

export async function enqueuePostGeneration(
  input: Omit<GeneratePostJobPayload, "postId">
): Promise<{ jobId: string; postId: string }> {
  const jobId = `gen_${randomUUID()}`;
  const { post, payload } = await createQueuedRecord(
    jobId,
    input.workspaceId,
    input.contentType,
    QUEUE_NAMES.AI_GENERATION,
    "GENERATE_POST",
    input
  );

  try {
    await aiGenerationQueue.add("generate-post", payload, { jobId });
  } catch {
    await markEnqueueFailure(jobId, post.id);
    throw new QueueUnavailableError();
  }

  return { jobId, postId: post.id };
}

export async function enqueueImageGeneration(
  input: Omit<GenerateImageJobPayload, "postId">
): Promise<{ jobId: string; postId: string }> {
  const jobId = `img_${randomUUID()}`;
  const { post, payload } = await createQueuedRecord(
    jobId,
    input.workspaceId,
    input.contentType,
    QUEUE_NAMES.IMAGE_GENERATION,
    "GENERATE_IMAGE",
    input
  );

  try {
    await imageGenerationQueue.add("generate-image", payload, { jobId });
  } catch {
    await markEnqueueFailure(jobId, post.id);
    throw new QueueUnavailableError();
  }

  return { jobId, postId: post.id };
}

async function createQueuedRecord<T extends { workspaceId: string; brandId: string }>(
  jobId: string,
  workspaceId: string,
  contentType: ContentType,
  queue: string,
  type: string,
  input: T
) {
  return prisma.$transaction(async (tx) => {
    const post = await tx.post.create({
      data: { brandId: input.brandId, contentType, status: "GENERATING" },
    });
    const payload = { ...input, postId: post.id };

    await tx.job.create({
      data: {
        id: jobId,
        workspaceId,
        queue,
        type,
        payload: payload as unknown as Prisma.InputJsonObject,
        status: "QUEUED",
      },
    });

    return { post, payload };
  });
}

async function markEnqueueFailure(jobId: string, postId: string) {
  await prisma
    .$transaction([
      prisma.job.update({
        where: { id: jobId },
        data: { status: "FAILED", error: "QUEUE_UNAVAILABLE" },
      }),
      prisma.post.update({ where: { id: postId }, data: { status: "FAILED" } }),
    ])
    .catch(() => undefined);
}

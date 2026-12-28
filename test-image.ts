import { PrismaClient } from "@prisma/client";
import { imageGenerationQueue, QUEUE_NAMES } from "./packages/core/src/index";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();

async function main() {
  const brand = await prisma.brand.findFirst({
    where: { workspace: { name: "Bellavista Trattoria" } },
    include: { workspace: { include: { subscription: true } } }
  });

  if (!brand || !brand.workspace || !brand.workspace.subscription) {
    throw new Error("Demo brand not found");
  }

  const jobId = `img_${randomUUID()}`;
  
  const post = await prisma.post.create({
    data: { brandId: brand.id, contentType: "PRODUCT", status: "GENERATING" },
  });
  
  const payload = {
    workspaceId: brand.workspace.id,
    brandId: brand.id,
    planId: brand.workspace.subscription.planId,
    contentType: "PRODUCT",
    template: "product",
    ratio: "1:1",
    prompt: "A photograph of a red fox in an autumn forest",
    postId: post.id
  };

  await prisma.job.create({
    data: {
      id: jobId,
      workspaceId: brand.workspace.id,
      queue: QUEUE_NAMES.IMAGE_GENERATION,
      type: "GENERATE_IMAGE",
      payload: payload as any,
      status: "QUEUED",
    },
  });

  await imageGenerationQueue.add("generate-image", payload, { jobId });

  console.log(`Enqueued job: ${jobId}, post: ${post.id}`);

  // Poll until job is done
  while (true) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    console.log(`Job status: ${job?.status}`);
    
    if (job?.status === "SUCCESS") {
      const media = await prisma.media.findFirst({ where: { postId: post.id } });
      console.log(`Media generated:`, media);
      break;
    } else if (job?.status === "FAILED") {
      console.error(`Job failed: ${job.error}`);
      break;
    }
  }
}

main().finally(() => prisma.$disconnect());

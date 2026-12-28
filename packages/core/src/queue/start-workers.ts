import { startAIGenerationWorker } from "./workers/ai-generation.worker";
import { startImageGenerationWorker } from "./workers/image-generation.worker";
import { startPublishingWorker } from "./workers/publishing.worker";

export function startAllWorkers() {
  // eslint-disable-next-line no-console
  console.log("[worker] starting text, image, and publishing workers...");
  const workers = [
    startAIGenerationWorker(),
    startImageGenerationWorker(),
    startPublishingWorker(),
  ];

  process.on("SIGTERM", async () => {
    // eslint-disable-next-line no-console
    console.log("[worker] SIGTERM received, closing workers gracefully...");
    await Promise.all(workers.map((worker) => worker.close()));
    process.exit(0);
  });

  // eslint-disable-next-line no-console
  console.log("[worker] ready.");
  return workers;
}

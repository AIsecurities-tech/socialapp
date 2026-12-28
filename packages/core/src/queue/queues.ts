import { Queue, QueueEvents } from "bullmq";
import { redis } from "../redis";

export const QUEUE_NAMES = {
  AI_GENERATION: "ai-generation",
  IMAGE_GENERATION: "image-generation",
  VIDEO_GENERATION: "video-generation",
  PUBLISHING: "publishing",
  ANALYTICS_SYNC: "analytics-sync",
  EMAIL: "email",
  NOTIFICATIONS: "notifications",
} as const;

const defaultJobOptions = {
  attempts: 5,
  backoff: { type: "exponential" as const, delay: 2000 }, // 2s, 4s, 8s, 16s, 32s
  removeOnComplete: { age: 3600, count: 1000 },
  removeOnFail: false, // keep failed jobs for dead-letter inspection in /admin/jobs
};

function makeQueue(name: string) {
  return new Queue(name, { connection: redis, defaultJobOptions });
}

export const aiGenerationQueue = makeQueue(QUEUE_NAMES.AI_GENERATION);
export const imageGenerationQueue = makeQueue(QUEUE_NAMES.IMAGE_GENERATION);
export const videoGenerationQueue = makeQueue(QUEUE_NAMES.VIDEO_GENERATION);
export const publishingQueue = makeQueue(QUEUE_NAMES.PUBLISHING);
export const analyticsSyncQueue = makeQueue(QUEUE_NAMES.ANALYTICS_SYNC);
export const emailQueue = makeQueue(QUEUE_NAMES.EMAIL);
export const notificationsQueue = makeQueue(QUEUE_NAMES.NOTIFICATIONS);

export const aiGenerationEvents = new QueueEvents(QUEUE_NAMES.AI_GENERATION, { connection: redis });

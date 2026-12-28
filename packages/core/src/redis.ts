import IORedis from "ioredis";

declare global {
  // eslint-disable-next-line no-var
  var __socialapp_redis: IORedis | undefined;
}

export const redis =
  global.__socialapp_redis ??
  new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
    maxRetriesPerRequest: null, // required by BullMQ
  });

if (process.env.NODE_ENV !== "production") global.__socialapp_redis = redis;

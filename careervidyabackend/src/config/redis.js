// Redis is OPTIONAL. Set REDIS_URL and rate limits, OTPs, cache and queues
// switch to Redis automatically. Without it, everything falls back to
// in-memory implementations (fine for a single dev instance).
import IORedis from "ioredis";
import { env } from "./env.js";
import { logger } from "./logger.js";

let client = null;

export const isRedisEnabled = () => Boolean(env.REDIS_URL);

export const getRedis = () => {
  if (!isRedisEnabled()) return null;
  if (client) return client;

  client = new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: null, // required by BullMQ
    enableReadyCheck: true,
    lazyConnect: false,
  });
  client.on("ready", () => logger.info("✅ Redis connected"));
  client.on("error", (err) => logger.error("Redis error", { err: err.message }));
  return client;
};

export const closeRedis = async () => {
  if (client) {
    await client.quit().catch(() => {});
    client = null;
  }
};

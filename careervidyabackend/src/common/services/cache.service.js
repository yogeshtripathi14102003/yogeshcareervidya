import { kv } from "./kv.service.js";
import { logger } from "../../config/logger.js";

const PREFIX = "cache:";

// cache.wrap("videos:list", 300, () => Video.find(...)) — read-through cache.
// Cache failures never break the request: we just fall through to the loader.
export const cache = {
  async wrap(key, ttlSeconds, loader) {
    const fullKey = PREFIX + key;
    try {
      const hit = await kv.get(fullKey);
      if (hit !== null) return hit;
    } catch (err) {
      logger.warn("Cache read failed", { key, err: err.message });
    }
    const value = await loader();
    try {
      await kv.set(fullKey, value, ttlSeconds);
    } catch (err) {
      logger.warn("Cache write failed", { key, err: err.message });
    }
    return value;
  },

  invalidate: (key) => kv.del(PREFIX + key).catch(() => 0),
  invalidatePrefix: (prefix) => kv.delByPrefix(PREFIX + prefix).catch(() => undefined),
};

// Express helper: cacheResponse(60) — caches JSON GET responses for public endpoints.
export const cacheResponse = (ttlSeconds, keyFn = (req) => req.originalUrl) => async (req, res, next) => {
  if (req.method !== "GET" || req.headers.authorization) return next();
  const key = `http:${keyFn(req)}`;
  try {
    const hit = await kv.get(PREFIX + key);
    if (hit) {
      res.setHeader("X-Cache", "HIT");
      return res.status(200).json(hit);
    }
  } catch {
    /* ignore */
  }
  const json = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 200) kv.set(PREFIX + key, body, ttlSeconds).catch(() => {});
    res.setHeader("X-Cache", "MISS");
    return json(body);
  };
  next();
};

export default cache;

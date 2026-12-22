// Minimal key/value store with TTL: Redis when REDIS_URL is set, memory otherwise.
// Used by OTP, cache and anything else that needs short-lived state.
import { getRedis } from "../../config/redis.js";

const memory = new Map(); // key -> { value, expiresAt }

const sweep = setInterval(() => {
  const now = Date.now();
  for (const [k, v] of memory) if (v.expiresAt && v.expiresAt <= now) memory.delete(k);
}, 60_000);
sweep.unref?.();

const memGet = (key) => {
  const hit = memory.get(key);
  if (!hit) return null;
  if (hit.expiresAt && hit.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return hit.value;
};

export const kv = {
  async get(key) {
    const r = getRedis();
    if (r) {
      const raw = await r.get(key);
      return raw === null ? null : JSON.parse(raw);
    }
    return memGet(key);
  },

  async set(key, value, ttlSeconds) {
    const r = getRedis();
    if (r) {
      const raw = JSON.stringify(value);
      return ttlSeconds ? r.set(key, raw, "EX", ttlSeconds) : r.set(key, raw);
    }
    memory.set(key, { value, expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null });
    return "OK";
  },

  async del(...keys) {
    const r = getRedis();
    if (r) return keys.length ? r.del(...keys) : 0;
    keys.forEach((k) => memory.delete(k));
    return keys.length;
  },

  async ttl(key) {
    const r = getRedis();
    if (r) return r.ttl(key);
    const hit = memory.get(key);
    if (!hit) return -2;
    return hit.expiresAt ? Math.max(0, Math.ceil((hit.expiresAt - Date.now()) / 1000)) : -1;
  },

  async delByPrefix(prefix) {
    const r = getRedis();
    if (r) {
      let cursor = "0";
      do {
        const [next, keys] = await r.scan(cursor, "MATCH", `${prefix}*`, "COUNT", 200);
        cursor = next;
        if (keys.length) await r.del(...keys);
      } while (cursor !== "0");
      return;
    }
    for (const k of memory.keys()) if (k.startsWith(prefix)) memory.delete(k);
  },
};

export default kv;

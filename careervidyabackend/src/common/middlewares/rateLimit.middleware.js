// Rate limiters. With REDIS_URL set, counters live in Redis so limits hold
// across multiple server instances / restarts; otherwise in-memory.
import * as rateLimitPkg from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import jwt from "jsonwebtoken";
import { getRedis } from "../../config/redis.js";

const { rateLimit } = rateLimitPkg;

const safeIpKey = (req) =>
  typeof rateLimitPkg.ipKeyGenerator === "function" ? rateLimitPkg.ipKeyGenerator(req.ip) : req.ip;

// Prefer the caller's user id so people sharing an office/NAT IP don't share a bucket.
// jwt.decode (not verify) is fine here: it only picks a bucket, it never grants access.
const userOrIpKey = (req) => {
  try {
    const h = req.headers.authorization;
    if (h?.startsWith("Bearer ")) {
      const decoded = jwt.decode(h.slice(7));
      if (decoded?.id) return `user:${decoded.id}`;
    }
  } catch {
    /* fall through */
  }
  return `ip:${safeIpKey(req)}`;
};

const makeStore = (prefix) => {
  const redis = getRedis();
  return redis
    ? new RedisStore({ prefix: `rl:${prefix}:`, sendCommand: (...args) => redis.call(...args) })
    : undefined;
};

export const createLimiter = ({ name, windowMs, max, message, byUser = true }) =>
  rateLimit({
    windowMs,
    limit: max,
    keyGenerator: byUser ? userOrIpKey : (req) => safeIpKey(req),
    standardHeaders: "draft-7",
    legacyHeaders: false,
    store: makeStore(name),
    message: { success: false, msg: message, message },
  });

const MIN = 60 * 1000;

/** Login / OTP — tight and IP based: protects against OTP bombing & credential stuffing. */
export const otpLimiter = createLimiter({ name: "otp", windowMs: MIN, max: 5, byUser: false, message: "Too many OTP requests. Please wait a minute." });
export const loginLimiter = createLimiter({ name: "login", windowMs: 15 * MIN, max: 20, byUser: false, message: "Too many login attempts. Try again later." });
/** Public forms (callback, contact, newsletter) — stops spam submissions. */
export const formLimiter = createLimiter({ name: "form", windowMs: 15 * MIN, max: 20, byUser: false, message: "Too many submissions. Please try again later." });
export const publicApiLimiter = createLimiter({ name: "public", windowMs: 15 * MIN, max: 2000, message: "Too many requests. Please slow down and try again shortly." });
export const authenticatedApiLimiter = createLimiter({ name: "authed", windowMs: 15 * MIN, max: 3000, message: "Too many requests from your account. Please slow down." });
export const adminApiLimiter = createLimiter({ name: "admin", windowMs: 15 * MIN, max: 5000, message: "Too many requests from your account. Please slow down." });
/** Global DDoS backstop — loose; the specific limiters above are the real protection. */
export const globalBackstopLimiter = createLimiter({ name: "global", windowMs: 15 * MIN, max: 6000, byUser: false, message: "Too many requests from this network. Please try again later." });

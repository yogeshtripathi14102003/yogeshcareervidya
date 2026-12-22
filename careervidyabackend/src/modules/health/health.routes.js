import { Router } from "express";
import mongoose from "mongoose";
import { getRedis, isRedisEnabled } from "../../config/redis.js";
import { channelStatus } from "../../common/services/messaging/index.js";
import { guards } from "../../common/middlewares/role.middleware.js";

const router = Router();

router.get("/ping", (_req, res) => res.send("pong 🏓"));

// Liveness/readiness for Docker & the deploy pipeline. No secrets in here.
router.get("/health", async (_req, res) => {
  const db = mongoose.connection.readyState === 1;
  let redis = "disabled";
  if (isRedisEnabled()) {
    try {
      redis = (await getRedis().ping()) === "PONG" ? "up" : "down";
    } catch {
      redis = "down";
    }
  }
  const ok = db && redis !== "down";
  res.status(ok ? 200 : 503).json({ status: ok ? "ok" : "degraded", db: db ? "up" : "down", redis, uptime: Math.round(process.uptime()) });
});

// Admin: which messaging channels have their keys configured.
router.get("/api/v1/system/messaging-status", ...guards.superAdmin, (_req, res) => res.json({ success: true, data: channelStatus() }));

export default router;

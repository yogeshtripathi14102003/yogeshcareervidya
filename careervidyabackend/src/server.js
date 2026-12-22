// Process entry: env → DB → Redis/queues → HTTP + Socket.IO → cron jobs.
import { env } from "./config/env.js"; // MUST be first: loads .env
import http from "http";
import { logger } from "./config/logger.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { closeRedis } from "./config/redis.js";
import { startWorkers, closeQueues } from "./common/services/queue.service.js";
import { createApp } from "./app.js";
import { initSocket } from "../socket.js";
import { seedDefaultAdmin } from "../seedAdmin.js";
import { startJobs, stopJobs } from "./jobs/index.js";

const start = async () => {
  await connectDB();
  await seedDefaultAdmin().catch((err) => logger.error("Admin seeding failed", { err: err.message }));

  startWorkers();

  const app = createApp();
  const server = http.createServer(app);
  server.keepAliveTimeout = 65_000; // > typical LB idle timeout (60s)
  server.headersTimeout = 66_000;
  initSocket(server);

  server.listen(env.PORT, () => logger.info(`🚀 API listening on :${env.PORT} (${env.NODE_ENV})`));
  startJobs();

  const shutdown = (signal) => {
    logger.info(`${signal} received — shutting down gracefully`);
    stopJobs();
    server.close(async () => {
      await Promise.allSettled([closeQueues(), closeRedis(), disconnectDB()]);
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 15_000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
};

process.on("unhandledRejection", (reason) => logger.error("Unhandled rejection", { reason: String(reason) }));
process.on("uncaughtException", (err) => {
  logger.error("Uncaught exception", { err: err.message, stack: err.stack });
  process.exit(1);
});

start().catch((err) => {
  logger.error("❌ Startup failed", { err: err.message });
  process.exit(1);
});

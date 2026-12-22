// Tiny leveled logger (no extra dependency). Swap for pino later if needed —
// everything imports { logger } from here, so it's a one-file change.
import { env } from "./env.js";

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const threshold = LEVELS[env.LOG_LEVEL] ?? LEVELS.info;

const write = (level, msg, meta) => {
  if (LEVELS[level] > threshold) return;
  const line = { t: new Date().toISOString(), level, msg, ...(meta && typeof meta === "object" ? meta : { meta }) };
  const out = env.isProd ? JSON.stringify(line) : `[${line.t}] ${level.toUpperCase()} ${msg}${meta ? " " + JSON.stringify(meta) : ""}`;
  (level === "error" ? console.error : level === "warn" ? console.warn : console.log)(out);
};

export const logger = {
  error: (msg, meta) => write("error", msg, meta),
  warn: (msg, meta) => write("warn", msg, meta),
  info: (msg, meta) => write("info", msg, meta),
  debug: (msg, meta) => write("debug", msg, meta),
};

export default logger;

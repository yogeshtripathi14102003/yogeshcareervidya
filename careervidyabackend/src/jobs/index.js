// Scheduled automation. With multiple API replicas, set RUN_JOBS=false on
// all but one so sweeps don't run twice.
import fs from "node:fs";
import cron from "node-cron";
import { logger } from "../config/logger.js";
import { runFollowUpSweep } from "../../utilities/followUpAutomationEngine.js";
import { recalculateAllOpenLeadScores } from "../../utilities/leadScoringEngine.js";

const tasks = [];

// Blue-green on the live server: two copies of the API share one database, so only the copy
// nginx sends traffic to may run jobs (else every follow-up goes out twice). deploy/deploy.sh
// writes the live colour to ACTIVE_COLOR_FILE; each copy knows its own DEPLOY_COLOR.
const isLiveCopy = () => {
  const file = process.env.ACTIVE_COLOR_FILE;
  const me = process.env.DEPLOY_COLOR;
  if (!file || !me) return true; // not blue-green (laptop, staging, PM2)
  try {
    return fs.readFileSync(file, "utf8").trim() === me;
  } catch {
    return false; // unsure → skip; the other copy runs it
  }
};

const schedule = (name, expr, fn) => {
  let running = false; // never overlap a slow run with the next tick
  tasks.push(
    cron.schedule(expr, async () => {
      if (running || !isLiveCopy()) return;
      running = true;
      try {
        await fn();
      } catch (err) {
        logger.error(`Job "${name}" failed`, { err: err.message });
      } finally {
        running = false;
      }
    })
  );
  logger.info(`⏱  Job scheduled: ${name} (${expr})`);
};

export const startJobs = () => {
  if (process.env.RUN_JOBS === "false") return logger.info("Jobs disabled on this instance (RUN_JOBS=false)");
  schedule("follow-up-sweep", "*/5 * * * *", runFollowUpSweep);
  schedule("lead-scoring", "*/15 * * * *", recalculateAllOpenLeadScores);
};

export const stopJobs = () => tasks.forEach((t) => t.stop());

// Scheduled automation. With multiple API replicas, set RUN_JOBS=false on
// all but one so sweeps don't run twice.
import cron from "node-cron";
import { logger } from "../config/logger.js";
import { runFollowUpSweep } from "../../utilities/followUpAutomationEngine.js";
import { recalculateAllOpenLeadScores } from "../../utilities/leadScoringEngine.js";

const tasks = [];

const schedule = (name, expr, fn) => {
  let running = false; // never overlap a slow run with the next tick
  tasks.push(
    cron.schedule(expr, async () => {
      if (running) return;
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

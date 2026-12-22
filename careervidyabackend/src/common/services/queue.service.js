// Background jobs. With Redis → BullMQ (persistent, retries survive restarts).
// Without Redis → in-process retry with exponential backoff (best effort).
//
//   registerProcessor("messaging", async (job) => { ... });
//   await enqueue("messaging", "send-sms", { to, body });
import { Queue, Worker } from "bullmq";
import { getRedis } from "../../config/redis.js";
import { logger } from "../../config/logger.js";

const processors = new Map(); // queueName -> fn(job)
const queues = new Map();
const workers = [];

const DEFAULT_JOB_OPTS = {
  attempts: 3,
  backoff: { type: "exponential", delay: 2000 },
  removeOnComplete: 500,
  removeOnFail: 1000,
};

const runInProcess = async (queueName, name, data, attempts = 3, delay = 2000) => {
  const fn = processors.get(queueName);
  if (!fn) return logger.error("No processor registered", { queueName, name });
  for (let i = 0; i < attempts; i++) {
    try {
      await fn({ name, data, attemptsMade: i });
      return;
    } catch (err) {
      if (i === attempts - 1) logger.error("Job failed after retries", { queueName, name, err: err.message });
      else await new Promise((r) => setTimeout(r, delay * 2 ** i));
    }
  }
};

export const registerProcessor = (queueName, fn) => {
  processors.set(queueName, fn);
};

/** Start BullMQ workers for every registered processor (call once at boot). */
export const startWorkers = () => {
  const connection = getRedis();
  if (!connection) {
    logger.info("Queues: Redis not configured — using in-process jobs");
    return;
  }
  for (const [queueName, fn] of processors) {
    const worker = new Worker(queueName, fn, { connection, concurrency: 5 });
    worker.on("failed", (job, err) => logger.error("Job failed", { queueName, job: job?.name, err: err.message }));
    workers.push(worker);
  }
  logger.info(`Queues: ${workers.length} BullMQ worker(s) started`);
};

export const enqueue = async (queueName, name, data, opts = {}) => {
  const connection = getRedis();
  if (!connection) {
    setImmediate(() => runInProcess(queueName, name, data, opts.attempts));
    return { id: null, inProcess: true };
  }
  if (!queues.has(queueName)) queues.set(queueName, new Queue(queueName, { connection }));
  return queues.get(queueName).add(name, data, { ...DEFAULT_JOB_OPTS, ...opts });
};

export const closeQueues = async () => {
  await Promise.allSettled([...workers.map((w) => w.close()), ...[...queues.values()].map((q) => q.close())]);
};

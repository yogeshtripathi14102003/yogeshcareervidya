import mongoose from "mongoose";
import dns from "dns";
import { env } from "./env.js";
import { logger } from "./logger.js";

// Local-dev workaround for flaky IPv6/link-local DNS when resolving Atlas SRV records.
if (!env.isProd) {
  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  } catch (err) {
    logger.warn("Could not set custom DNS servers", { err: err.message });
  }
}

mongoose.set("strictQuery", true);

let connecting = null;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connecting) return connecting;

  connecting = mongoose
    .connect(env.MONGODB, {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 10_000,
      autoIndex: !env.isProd, // build indexes in dev; manage them explicitly in prod
    })
    .then((conn) => {
      logger.info(`✅ MongoDB connected — ${env.APP_ENV}: ${env.db.label}`);
      return conn.connection;
    })
    .finally(() => {
      connecting = null;
    });

  return connecting;
};

export const disconnectDB = () => mongoose.disconnect();

export default connectDB;

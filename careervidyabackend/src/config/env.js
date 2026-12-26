// Single place that loads and validates environment variables.
// Import this FIRST (src/server.js does) so every other module sees a
// populated process.env. Never read process.env directly in new code —
// import { env } from "../config/env.js" instead.
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

// ---- Which env file ----
// APP_ENV picks the file, so each environment has its own database and keys:
//   local      → .env.local       (npm run dev on a laptop — local MongoDB)
//   docker     → .env.docker      (docker compose — the compose MongoDB container)
//   staging    → .env.staging     (testing site on the server — its own careervidya_staging database)
//   production → .env.production  (live server — Atlas)
// Real environment variables (docker env_file, CI) always win over the files;
// .env is only a fallback for older setups.
const APP_ENV = String(process.env.APP_ENV || (process.env.NODE_ENV === "production" ? "production" : "local")).toLowerCase();
for (const file of [`.env.${APP_ENV}`, ".env"]) {
  const full = path.resolve(process.cwd(), file);
  if (fs.existsSync(full)) dotenv.config({ path: full, quiet: true }); // first file wins (no override)
}

const bool = (def) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === "" ? def : ["1", "true", "yes"].includes(v.toLowerCase())));

const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" ? v.trim() : undefined));

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  APP_ENV: z.enum(["local", "docker", "staging", "production", "test"]).default("local"),
  ALLOW_LIVE_DB: bool(false), // only for a deliberate one-off (e.g. copying live data to local)
  PORT: z.coerce.number().int().positive().default(8080),

  // Database / cache
  MONGODB: z.string().min(1, "MONGODB is required"),
  REDIS_URL: optional, // e.g. redis://:password@redis:6379 — optional, falls back to memory

  // Auth
  JWT_ACCESS_SECRET: z.string().min(1, "JWT_ACCESS_SECRET is required"),
  JWT_REFRESH_SECRET: z.string().min(1, "JWT_REFRESH_SECRET is required"),
  ACCESS_TOKEN_EXPIRY: z.string().default("15m"),
  REFRESH_TOKEN_EXPIRY: z.string().default("7d"),
  SESSION_SECRET: optional,
  COOKIE_DOMAIN: z.string().default(".careervidya.in"),

  // CORS — comma separated list
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:3000,https://careervidya.in,https://www.careervidya.in"),

  // Google OAuth
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  GOOGLE_CALLBACK_URL: optional,

  // Email (SMTP). Defaults to Gmail when only EMAIL_USER/EMAIL_PASS are set.
  EMAIL_USER: optional,
  EMAIL_PASS: optional,
  EMAIL_FROM_NAME: z.string().default("CareerVidya"),
  SMTP_HOST: optional,
  SMTP_PORT: z.coerce.number().optional(),

  // Twilio — SMS + WhatsApp + (optional) Verify. Just fill these keys in.
  TWILIO_SID: optional,
  TWILIO_AUTH_TOKEN: optional,
  TWILIO_PHONE: optional, // SMS sender, e.g. +1415xxxxxxx
  TWILIO_PHONE_NUMBER: optional, // legacy alias of TWILIO_PHONE
  TWILIO_WHATSAPP_FROM: optional, // e.g. whatsapp:+14155238886
  TWILIO_VERIFY_SERVICE_SID: optional, // if set, OTPs go through Twilio Verify
  DEFAULT_COUNTRY_CODE: z.string().default("+91"),

  // OTP policy
  OTP_LENGTH: z.coerce.number().int().min(4).max(8).default(6),
  OTP_TTL_SECONDS: z.coerce.number().int().positive().default(300),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().nonnegative().default(30),

  // Misc
  LOG_LEVEL: z.enum(["error", "warn", "info", "debug"]).default("info"),
  MESSAGING_DRY_RUN: bool(false), // true = log messages instead of sending (dev/testing)
  // Staging only: comma-separated emails/phones of the team. Messages go out only to these;
  // everyone else (real students in the copied data) gets a dry run. Ignored on live.
  MESSAGING_ALLOWLIST: optional,
  FRONTEND_URL: optional,
  BACKEND_PUBLIC_URL: optional,
  ADMIN_NOTIFICATION_EMAIL: optional,
});

const parsed = schema.safeParse({ ...process.env, APP_ENV });

if (!parsed.success) {
  console.error("❌ Invalid environment configuration:");
  for (const issue of parsed.error.issues) {
    console.error(`   - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

const raw = parsed.data;
const isProd = raw.NODE_ENV === "production";

// ---- Database safety ----
// Describes the database without its user/password, for logs: "atlas (cluster0.xxxx.mongodb.net/careervidya)".
export const describeDb = (uri = "") => {
  const m = String(uri).match(/^mongodb(\+srv)?:\/\/(?:[^@/]*@)?([^/?]+)\/?([^?]*)/i);
  const host = m?.[2] || "unknown";
  const name = m?.[3] || "(default)";
  const kind = m?.[1] || /\.mongodb\.net$/i.test(host)
    ? "atlas"
    : /^(localhost|127\.0\.0\.1|\[?::1\]?)(:\d+)?$/i.test(host)
      ? "local"
      : /^mongo(:\d+)?$/i.test(host)
        ? "docker"
        : "remote";
  return { kind, host, name, label: `${kind} (${host}/${name})` };
};

const db = describeDb(raw.MONGODB);
// Staging may use Atlas, but only a database whose name says "staging", and it must never
// message real students: either dry-run everything or allow only the team's own addresses.
if (raw.APP_ENV === "staging") {
  if (db.kind === "atlas" && !/staging/i.test(db.name)) {
    console.error(`❌ APP_ENV=staging must use a staging database (name containing "staging"), not ${db.name}.`);
    process.exit(1);
  }
  if (!raw.MESSAGING_DRY_RUN && !raw.MESSAGING_ALLOWLIST) {
    console.error("❌ APP_ENV=staging needs MESSAGING_DRY_RUN=true or MESSAGING_ALLOWLIST=<team emails/phones>, so real students are never messaged.");
    process.exit(1);
  }
}
if (raw.APP_ENV !== "production" && raw.APP_ENV !== "staging" && db.kind === "atlas" && !raw.ALLOW_LIVE_DB) {
  console.error(
    `❌ APP_ENV=${raw.APP_ENV} is pointing at the LIVE database (${db.host}).\n` +
      `   Refusing to start so local testing can't change live data.\n` +
      `   Put a local database in .env.${raw.APP_ENV} (e.g. MONGODB=mongodb://127.0.0.1:27017/careervidya_local),\n` +
      `   or set ALLOW_LIVE_DB=true only if you really mean it.`
  );
  process.exit(1);
}
if (raw.APP_ENV === "production" && db.kind === "local") {
  console.warn("⚠️  APP_ENV=production but MONGODB points at localhost — is .env.production filled in?");
}

if (isProd && !raw.SESSION_SECRET) {
  console.error("❌ SESSION_SECRET is required in production.");
  process.exit(1);
}
if (isProd && (raw.JWT_ACCESS_SECRET.length < 32 || raw.JWT_REFRESH_SECRET.length < 32)) {
  console.warn("⚠️  JWT secrets should be at least 32 characters in production.");
}

export const env = Object.freeze({
  ...raw,
  isProd,
  isDev: raw.NODE_ENV === "development",
  db, // { kind, host, name, label } — never contains the password
  corsOrigins: raw.CORS_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean),
  messagingAllowlist: raw.APP_ENV === "staging" && raw.MESSAGING_ALLOWLIST
    ? raw.MESSAGING_ALLOWLIST.split(",").map((v) => v.trim().toLowerCase()).filter(Boolean)
    : null,
  twilio: {
    sid: raw.TWILIO_SID,
    token: raw.TWILIO_AUTH_TOKEN,
    smsFrom: raw.TWILIO_PHONE || raw.TWILIO_PHONE_NUMBER,
    whatsappFrom: raw.TWILIO_WHATSAPP_FROM,
    verifyServiceSid: raw.TWILIO_VERIFY_SERVICE_SID,
  },
});

export default env;

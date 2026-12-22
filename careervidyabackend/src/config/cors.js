import { env } from "./env.js";

// Exact-match allowlist from CORS_ORIGINS. Requests with no Origin header
// (server-to-server, curl, Next.js rewrites) are allowed.
export const corsOptions = {
  origin(origin, cb) {
    if (!origin || env.corsOrigins.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
  maxAge: 600,
};

export const cookieOptions = (extra = {}) => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: "lax",
  path: "/",
  ...(env.isProd && { domain: env.COOKIE_DOMAIN }),
  ...extra,
});

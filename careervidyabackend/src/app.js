// Express app: security → parsing → protection → auth → modules → errors.
// No DB connection or listen() here — that's src/server.js, so the app can
// be imported by tests without side effects.
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";

import { env } from "./config/env.js";
import { corsOptions } from "./config/cors.js";
import { sessionMiddleware } from "./config/session.js";
import passport from "../config/passport.js";
import { requestId } from "./common/middlewares/requestId.middleware.js";
import { sanitizeInputs } from "./common/middlewares/sanitize.middleware.js";
import { globalBackstopLimiter } from "./common/middlewares/rateLimit.middleware.js";
import { notFound, errorHandler } from "./common/middlewares/error.middleware.js";
import { registerModules } from "./modules/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.join(__dirname, "..", "uploads");

export const createApp = () => {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1); // behind nginx / load balancer: one hop

  // ---- Security headers ----
  app.use(requestId);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }, // let careervidya.in load /uploads images
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } }, // API serves JSON only
      hsts: env.isProd ? { maxAge: 63072000, includeSubDomains: true, preload: true } : false,
    })
  );
  app.use(cors(corsOptions));

  // ---- Parsing (bounded sizes stop memory-exhaustion payloads) ----
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb", parameterLimit: 1000 }));
  app.use(cookieParser());

  // ---- Protection ----
  app.use(globalBackstopLimiter);
  app.use(sanitizeInputs);
  app.use(morgan(env.isProd ? "combined" : "dev", { skip: (req) => req.url === "/health" }));

  // ---- Session (Google OAuth handshake only) ----
  app.use(sessionMiddleware);
  app.use(passport.initialize());
  app.use(passport.session());

  // ---- Static uploads: no directory listing, no dotfiles ----
  app.use(
    "/uploads",
    (_req, res, next) => {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox"); // uploaded HTML/SVG can't run scripts
      next();
    },
    express.static(UPLOADS_DIR, {
      dotfiles: "deny",
      index: false,
      maxAge: "7d",
      // runs after serve-static's own Cache-Control, so it wins
      setHeaders: (res, filePath) => {
        if (/[\\/]documents[\\/]/.test(filePath)) {
          // applicant identity documents: never cached by proxies/CDN, never indexed
          res.setHeader("Cache-Control", "private, no-store");
          res.setHeader("X-Robots-Tag", "noindex, nofollow");
          res.setHeader("Referrer-Policy", "no-referrer");
        }
      },
    })
  );

  // ---- Feature modules (+ legacy routers, same URLs) ----
  registerModules(app);

  app.use(notFound);
  app.use(errorHandler);
  return app;
};

export default createApp;

// express-session is only needed for the Google OAuth (passport) handshake.
import session from "express-session";
import MongoStore from "connect-mongo";
import { env } from "./env.js";

export const sessionMiddleware = session({
  name: "cv.sid",
  secret: env.SESSION_SECRET || "dev-only-session-secret-change-me",
  resave: false,
  saveUninitialized: false,
  store: env.isProd ? MongoStore.create({ mongoUrl: env.MONGODB, ttl: 60 * 60 * 24 }) : undefined,
  cookie: {
    httpOnly: true,
    secure: env.isProd,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24,
  },
});

export default sessionMiddleware;

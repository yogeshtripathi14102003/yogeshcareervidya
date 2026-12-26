// Server-side only: where this site's server reaches the backend.
// Never sent to the browser — the browser only ever calls this site's own /api/v1/*.
//
//   npm run dev        → http://localhost:8080 (your local backend + local test DB)
//   npm run dev:live   → the live API (from .env.live) — real data, be careful
//   production/docker  → API_URL from the environment (http://api:8080 in docker)
export const API_URL = (process.env.API_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:8080")).replace(/\/+$/, "");

// Turns a file path stored in the database into a URL the browser can load
// WITHOUT exposing the backend address:
//   "uploads/a.png" | "/uploads/a.png"  ->  "/uploads/a.png"   (same-origin; proxied to the API)
//   "http(s)://<any host>/uploads/a.png" -> "/uploads/a.png"   (old records with the API host)
//   "https://res.cloudinary.com/…png"   ->  same image, with f_auto,q_auto (smaller WebP/AVIF)
// Pass { original: true } for documents (marksheets, IDs) that must stay exactly as uploaded.
// The proxy rule lives in next.config.mjs (dev) and deploy/nginx/nginx.conf (prod).
import { cldUrl } from "@/lib/cloudinary.js";

export function assetUrl(path, fallback = "", { original = false } = {}) {
  if (!path || typeof path !== "string") return fallback;
  const p = path.trim();
  if (!p) return fallback;
  if (p.startsWith("data:") || p.startsWith("blob:")) return p;
  if (/^(https?:)?\/\//i.test(p)) {
    // Old records store the API's own address ("http://<api-host>/uploads/…"): load them
    // through this site instead, so the backend host never reaches the browser.
    const m = p.match(/^(?:https?:)?\/\/[^/]+(\/uploads\/.*)$/i);
    if (m) return m[1];
    return original ? p : cldUrl(p); // Cloudinary photos get f_auto,q_auto; anything else is left as is
  }
  return `/${p.replace(/^\/+/, "")}`;
}

export default assetUrl;

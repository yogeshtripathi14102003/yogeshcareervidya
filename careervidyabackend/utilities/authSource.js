// Cleans the "where did this sign-up / login come from" data the browser sends.
// Everything is optional; unknown keys are dropped and every value is a short
// plain string, so this can be stored on Student / Lead documents as-is.

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Only same-site paths ("/course/online-mba?x=1"), never full URLs or scripts.
const path = (v) => {
  const s = str(v, 300);
  return s.startsWith("/") && !s.startsWith("//") ? s : "";
};

// Keep just the referring site's host ("www.google.com"), not full URLs with personal query strings.
const host = (v) => {
  const s = str(v, 500);
  if (!s) return "";
  try {
    return new URL(s).hostname.slice(0, 200);
  } catch {
    return "";
  }
};

export const deviceFromUserAgent = (ua = "") => {
  const s = String(ua).toLowerCase();
  if (/ipad|tablet/.test(s)) return "tablet";
  if (/mobi|android|iphone/.test(s)) return "mobile";
  return s ? "desktop" : "";
};

/** raw: req.body.source; ua: req.headers["user-agent"] */
export const cleanAuthSource = (raw, ua) => {
  const r = raw && typeof raw === "object" ? raw : {};
  const out = {
    page: path(r.page),
    pageTitle: str(r.pageTitle, 200),
    landingPage: path(r.landingPage),
    referrer: host(r.referrer),
    utmSource: str(r.utmSource, 100),
    utmMedium: str(r.utmMedium, 100),
    utmCampaign: str(r.utmCampaign, 150),
    device: deviceFromUserAgent(ua),
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
};

/** "/course/online-mba" -> "the /course/online-mba page" for notification text. */
export const describePage = (src) => (src?.page ? ` from ${src.page}` : "");

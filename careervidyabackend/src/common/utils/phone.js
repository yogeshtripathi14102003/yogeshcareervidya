import { env } from "../../config/env.js";

// Normalizes Indian/international numbers to E.164 (+919876543210).
// Returns null when the input can't be a valid phone number.
export const toE164 = (input, defaultCountryCode = env.DEFAULT_COUNTRY_CODE) => {
  if (!input) return null;
  let s = String(input).trim().replace(/[\s\-().]/g, "");
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (!s.startsWith("+")) {
    s = s.replace(/^0+/, "");
    s = defaultCountryCode + s;
  }
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
};

export const isEmail = (v) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

// For logs — never log full phone numbers / emails.
export const mask = (v = "") => {
  const s = String(v);
  if (s.includes("@")) {
    const [u, d] = s.split("@");
    return `${u.slice(0, 2)}***@${d}`;
  }
  return s.length > 4 ? `${"*".repeat(s.length - 4)}${s.slice(-4)}` : "****";
};

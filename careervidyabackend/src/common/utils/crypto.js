import crypto from "crypto";

// Cryptographically secure numeric code (Math.random is NOT safe for OTPs).
export const randomNumericCode = (length = 6) => {
  const max = 10 ** length;
  return crypto.randomInt(0, max).toString().padStart(length, "0");
};

export const sha256 = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");

// Constant-time string comparison to avoid timing attacks on hashes.
export const safeEqual = (a, b) => {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
};

export const escapeRegex = (s = "") => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

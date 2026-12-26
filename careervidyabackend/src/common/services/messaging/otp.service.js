// Reusable OTP engine for SMS / WhatsApp / email.
//
//   await otp.send({ to: "9876543210", channel: "sms", purpose: "login" });
//   const ok = await otp.verify({ to: "9876543210", purpose: "login", code: "123456" });
//
// Codes are crypto-random, stored only as a SHA-256 hash (Redis or memory)
// with TTL, resend cooldown and an attempt limit. If TWILIO_VERIFY_SERVICE_SID
// is set, SMS/WhatsApp OTPs are delegated to Twilio Verify instead.
import { env } from "../../../config/env.js";
import { kv } from "../kv.service.js";
import { ApiError } from "../../utils/ApiError.js";
import { toE164, isEmail, mask } from "../../utils/phone.js";
import { randomNumericCode, sha256, safeEqual } from "../../utils/crypto.js";
import { logger } from "../../../config/logger.js";
import { messaging } from "./messaging.service.js";
import { twilioProvider } from "./providers/twilio.provider.js";
import { showDevOtp } from "../../utils/devOtp.js";

export const OTP_CHANNELS = ["sms", "whatsapp", "email"];

const normalizeTarget = (to, channel) => {
  if (channel === "email") {
    if (!isEmail(to)) throw ApiError.badRequest("A valid email address is required");
    return to.trim().toLowerCase();
  }
  const phone = toE164(to);
  if (!phone) throw ApiError.badRequest("A valid mobile number is required");
  return phone;
};

const keys = (purpose, target) => ({
  code: `otp:${purpose}:${target}`,
  cooldown: `otp:cd:${purpose}:${target}`,
});

const useTwilioVerify = (channel) => channel !== "email" && twilioProvider.isConfigured.verify();

export const otp = {
  async send({ to, channel = "sms", purpose = "verify" }) {
    if (!OTP_CHANNELS.includes(channel)) throw ApiError.badRequest(`Unsupported OTP channel: ${channel}`);
    const target = normalizeTarget(to, channel);
    const k = keys(purpose, target);

    const cooldownLeft = await kv.ttl(k.cooldown);
    if (cooldownLeft > 0) {
      throw ApiError.tooMany(`Please wait ${cooldownLeft}s before requesting a new code`, { code: "OTP_COOLDOWN", details: { retryAfter: cooldownLeft } });
    }

    const minutes = Math.round(env.OTP_TTL_SECONDS / 60);

    if (useTwilioVerify(channel)) {
      await twilioProvider.verifyStart(target, channel);
      await kv.set(k.code, { provider: "twilio-verify", channel, attempts: 0 }, env.OTP_TTL_SECONDS);
    } else {
      const code = randomNumericCode(env.OTP_LENGTH);
      await kv.set(k.code, { hash: sha256(`${purpose}:${target}:${code}`), channel, attempts: 0 }, env.OTP_TTL_SECONDS);
      showDevOtp(target, code);
      const tpl = messaging.templates.otp({ code, minutes });
      // Sent synchronously so the user gets a real error if delivery fails.
      if (channel === "sms") await messaging.sms(target, tpl.sms);
      else if (channel === "whatsapp") await messaging.whatsapp(target, tpl.whatsapp);
      else await messaging.email({ to: target, subject: tpl.email.subject, text: tpl.email.text });
    }

    if (env.OTP_RESEND_COOLDOWN_SECONDS > 0) await kv.set(k.cooldown, 1, env.OTP_RESEND_COOLDOWN_SECONDS);
    logger.info("OTP sent", { channel, purpose, to: mask(target) });
    return { target, channel, expiresIn: env.OTP_TTL_SECONDS, resendIn: env.OTP_RESEND_COOLDOWN_SECONDS };
  },

  /** Returns true on success; throws ApiError with a clear message otherwise. Codes are single-use. */
  async verify({ to, purpose = "verify", code, channel }) {
    if (!code || !/^\d{4,8}$/.test(String(code))) throw ApiError.badRequest("Invalid code format");
    const target = normalizeTarget(to, channel || (isEmail(to) ? "email" : "sms"));
    const k = keys(purpose, target);
    const record = await kv.get(k.code);

    if (!record) throw ApiError.badRequest("Code expired or not requested", { code: "OTP_EXPIRED" });
    if (record.attempts >= env.OTP_MAX_ATTEMPTS) {
      await kv.del(k.code);
      throw ApiError.tooMany("Too many attempts. Request a new code.", { code: "OTP_LOCKED" });
    }

    const ok =
      record.provider === "twilio-verify"
        ? await twilioProvider.verifyCheck(target, String(code))
        : safeEqual(record.hash, sha256(`${purpose}:${target}:${code}`));

    if (!ok) {
      const ttl = await kv.ttl(k.code);
      await kv.set(k.code, { ...record, attempts: record.attempts + 1 }, ttl > 0 ? ttl : env.OTP_TTL_SECONDS);
      throw ApiError.badRequest("Invalid code", { code: "OTP_INVALID" });
    }

    await kv.del(k.code, k.cooldown);
    return true;
  },
};

export default otp;

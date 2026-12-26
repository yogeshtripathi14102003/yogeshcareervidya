// One API for every outbound channel. Usage:
//   import { messaging } from "../../common/services/messaging/index.js";
//   await messaging.sms("+9198xxxxxxx", "Hello");               // send now
//   await messaging.whatsapp("9876543210", "Hello");            // number auto-normalized
//   await messaging.email({ to, subject, html });
//   await messaging.queue.sms(to, text);                        // background + retries
//   await messaging.notify({ channels: ["sms","whatsapp"], to: phone, template: "slotBooked", data })
import { env } from "../../../config/env.js";
import { logger } from "../../../config/logger.js";
import { toE164, mask, isEmail } from "../../utils/phone.js";
import { enqueue, registerProcessor } from "../queue.service.js";
import { twilioProvider } from "./providers/twilio.provider.js";
import { smtpProvider } from "./providers/smtp.provider.js";
import { templates } from "./templates.js";

const QUEUE = "messaging";

const dryRun = (channel, to, payload) => {
  logger.info(`[DRY RUN] ${channel} → ${mask(to)}`, { payload });
  return { id: `dry-${Date.now()}`, status: "dry-run" };
};

// Staging only (env.messagingAllowlist is null on live, so live sending is unchanged):
// a message goes out only if its recipient is on the team allowlist; others are dry-run.
const allowed = env.messagingAllowlist
  ? new Set(env.messagingAllowlist.map((v) => (isEmail(v) ? v : toE164(v) || v)))
  : null;
const blockedOnStaging = (to) => !!allowed && !allowed.has(String(to).trim().toLowerCase());

const requirePhone = (to) => {
  const e164 = toE164(to);
  if (!e164) throw new Error(`Invalid phone number: ${mask(to)}`);
  return e164;
};

const sms = async (to, body) => {
  const phone = requirePhone(to);
  if (env.MESSAGING_DRY_RUN || blockedOnStaging(phone)) return dryRun("sms", phone, body);
  const res = await twilioProvider.sendSms(phone, body);
  logger.info("SMS sent", { to: mask(phone), id: res.id });
  return res;
};

const whatsapp = async (to, body, opts) => {
  const phone = requirePhone(to);
  if (env.MESSAGING_DRY_RUN || blockedOnStaging(phone)) return dryRun("whatsapp", phone, body);
  const res = await twilioProvider.sendWhatsApp(phone, body, opts);
  logger.info("WhatsApp sent", { to: mask(phone), id: res.id });
  return res;
};

const email = async ({ to, subject, html, text, attachments, replyTo }) => {
  if (!to) throw new Error("Email recipient missing");
  if (env.MESSAGING_DRY_RUN || blockedOnStaging(to)) return dryRun("email", to, { subject });
  const res = await smtpProvider.sendEmail({ to, subject, html, text, attachments, replyTo });
  logger.info("Email sent", { to: mask(to), id: res.id });
  return res;
};

const send = { sms, whatsapp, email };

// Background processor (BullMQ worker or in-process fallback).
registerProcessor(QUEUE, async (job) => {
  const { channel, args } = job.data;
  if (!send[channel]) throw new Error(`Unknown channel: ${channel}`);
  await send[channel](...args);
});

const queue = {
  sms: (to, body) => enqueue(QUEUE, "sms", { channel: "sms", args: [to, body] }),
  whatsapp: (to, body, opts) => enqueue(QUEUE, "whatsapp", { channel: "whatsapp", args: [to, body, opts] }),
  email: (payload) => enqueue(QUEUE, "email", { channel: "email", args: [payload] }),
};

/** Send a named template over several channels. Never throws; returns per-channel results. */
const notify = async ({ channels = ["sms"], to, email: emailTo, template, data = {}, background = true }) => {
  const tpl = templates[template]?.(data);
  if (!tpl) throw new Error(`Unknown template: ${template}`);
  const runner = background ? queue : send;
  const configured = channelStatus();
  const results = {};
  for (const ch of channels) {
    if (!configured[ch] && !env.MESSAGING_DRY_RUN) {
      results[ch] = { skipped: "channel not configured" }; // just add the keys in .env to enable
      continue;
    }
    try {
      if (ch === "sms" && tpl.sms && to) results.sms = await runner.sms(to, tpl.sms);
      else if (ch === "whatsapp" && tpl.whatsapp && to) results.whatsapp = await runner.whatsapp(to, tpl.whatsapp);
      else if (ch === "email" && tpl.email && (emailTo || isEmail(to))) {
        results.email = await runner.email({ to: emailTo || to, ...tpl.email });
      }
    } catch (err) {
      logger.error(`notify(${ch}) failed`, { template, err: err.message });
      results[ch] = { error: err.message };
    }
  }
  return results;
};

export const channelStatus = () => ({
  sms: twilioProvider.isConfigured.sms(),
  whatsapp: twilioProvider.isConfigured.whatsapp(),
  twilioVerify: twilioProvider.isConfigured.verify(),
  email: smtpProvider.isConfigured(),
  dryRun: env.MESSAGING_DRY_RUN,
});

export const messaging = { ...send, queue, notify, templates, status: channelStatus };
export default messaging;

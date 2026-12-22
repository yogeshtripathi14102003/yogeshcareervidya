// Twilio adapter — SMS, WhatsApp and Verify. Only needs keys in .env:
//   TWILIO_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE            (SMS)
//   TWILIO_WHATSAPP_FROM=whatsapp:+14155238886              (WhatsApp)
//   TWILIO_VERIFY_SERVICE_SID=VAxxxxxxxx                    (optional: Twilio-managed OTP)
import twilio from "twilio";
import { env } from "../../../../config/env.js";

let client = null;

const getClient = () => {
  if (!env.twilio.sid || !env.twilio.token) {
    throw new Error("Twilio is not configured: set TWILIO_SID and TWILIO_AUTH_TOKEN");
  }
  if (!client) client = twilio(env.twilio.sid, env.twilio.token);
  return client;
};

export const twilioProvider = {
  name: "twilio",

  isConfigured: {
    sms: () => Boolean(env.twilio.sid && env.twilio.token && env.twilio.smsFrom),
    whatsapp: () => Boolean(env.twilio.sid && env.twilio.token && env.twilio.whatsappFrom),
    verify: () => Boolean(env.twilio.sid && env.twilio.token && env.twilio.verifyServiceSid),
  },

  async sendSms(to, body) {
    if (!env.twilio.smsFrom) throw new Error("Twilio SMS sender missing: set TWILIO_PHONE");
    const msg = await getClient().messages.create({ to, from: env.twilio.smsFrom, body });
    return { id: msg.sid, status: msg.status };
  },

  async sendWhatsApp(to, body, { mediaUrl, contentSid, contentVariables } = {}) {
    if (!env.twilio.whatsappFrom) throw new Error("Twilio WhatsApp sender missing: set TWILIO_WHATSAPP_FROM");
    const from = env.twilio.whatsappFrom.startsWith("whatsapp:") ? env.twilio.whatsappFrom : `whatsapp:${env.twilio.whatsappFrom}`;
    const payload = { to: `whatsapp:${to}`, from };
    // Business-initiated WhatsApp messages outside the 24h window need an
    // approved template (contentSid). Free-form `body` works inside the window / sandbox.
    if (contentSid) {
      payload.contentSid = contentSid;
      if (contentVariables) payload.contentVariables = JSON.stringify(contentVariables);
    } else {
      payload.body = body;
    }
    if (mediaUrl) payload.mediaUrl = [].concat(mediaUrl);
    const msg = await getClient().messages.create(payload);
    return { id: msg.sid, status: msg.status };
  },

  // Twilio Verify: Twilio generates, sends and checks the code.
  async verifyStart(to, channel = "sms") {
    const v = await getClient().verify.v2.services(env.twilio.verifyServiceSid).verifications.create({ to, channel });
    return { id: v.sid, status: v.status };
  },

  async verifyCheck(to, code) {
    const r = await getClient().verify.v2.services(env.twilio.verifyServiceSid).verificationChecks.create({ to, code });
    return r.status === "approved";
  },
};

export default twilioProvider;

// Generic OTP over SMS / WhatsApp / email (backend: /api/v1/otp).
import { ENDPOINTS } from "@/lib/api";
import { http } from "./http.js";

export const otpService = {
  /** channel: "sms" | "whatsapp" | "email" */
  send: ({ to, channel = "sms", purpose = "verify" }) => http.post(ENDPOINTS.otp.send, { to, channel, purpose }),
  /** Resolves to { verified, verificationToken } */
  verify: ({ to, code, channel, purpose = "verify" }) =>
    http.post(ENDPOINTS.otp.verify, { to, code, channel, purpose }).then((r) => r.data),
};

export default otpService;

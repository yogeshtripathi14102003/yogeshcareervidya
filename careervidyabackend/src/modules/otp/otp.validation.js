import { z } from "zod";

const PURPOSES = ["verify", "login", "register", "reset-password", "callback", "lead"];

export const sendOtpSchema = z.object({
  to: z.string().trim().min(5).max(150),
  channel: z.enum(["sms", "whatsapp", "email"]).default("sms"),
  purpose: z.enum(PURPOSES).default("verify"),
});

export const verifyOtpSchema = z.object({
  to: z.string().trim().min(5).max(150),
  code: z.string().trim().regex(/^\d{4,8}$/, "Invalid code"),
  channel: z.enum(["sms", "whatsapp", "email"]).optional(),
  purpose: z.enum(PURPOSES).default("verify"),
});

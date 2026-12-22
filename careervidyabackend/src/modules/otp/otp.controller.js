import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess } from "../../common/utils/ApiResponse.js";
import { otp } from "../../common/services/messaging/index.js";

// Generic OTP endpoints any flow can use (forms, lead capture, phone verification).
// On success we return a short-lived signed `verificationToken`; other endpoints
// call verifyVerificationToken() to trust that the phone/email was verified.
export const sendOtp = asyncHandler(async (req, res) => {
  const result = await otp.send(req.body);
  sendSuccess(res, { message: "OTP sent successfully", data: { channel: result.channel, expiresIn: result.expiresIn, resendIn: result.resendIn } });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const { to, code, channel, purpose } = req.body;
  await otp.verify({ to, code, channel, purpose });
  const verificationToken = jwt.sign({ sub: to, purpose, typ: "otp-verified" }, env.JWT_ACCESS_SECRET, { expiresIn: "15m" });
  sendSuccess(res, { message: "Verified", data: { verified: true, verificationToken } });
});

export const verifyVerificationToken = (token, { to, purpose }) => {
  try {
    const p = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] });
    return p.typ === "otp-verified" && (!to || p.sub === to) && (!purpose || p.purpose === purpose);
  } catch {
    return false;
  }
};

"use client";
// OTP flow state for any form: send → countdown → verify.
//
//   const otp = useOtp({ channel: "whatsapp", purpose: "callback" });
//   await otp.send(phone);  otp.cooldown  →  await otp.verify(phone, code)  →  otp.verificationToken
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { otpService } from "@/services/otp.service.js";
import { getErrorMessage } from "@/lib/api";

export function useOtp({ channel = "sms", purpose = "verify" } = {}) {
  const [status, setStatus] = useState("idle"); // idle | sending | sent | verifying | verified
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState(null);
  const [verificationToken, setToken] = useState(null);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const send = useCallback(
    async (to) => {
      setError(null);
      setStatus("sending");
      try {
        const res = await otpService.send({ to, channel, purpose });
        setCooldown(res?.data?.resendIn ?? 30);
        setStatus("sent");
        toast.success(`Code sent via ${channel === "whatsapp" ? "WhatsApp" : channel.toUpperCase()}`);
        return true;
      } catch (err) {
        const retry = err?.response?.data?.details?.retryAfter;
        if (retry) setCooldown(retry);
        setError(getErrorMessage(err));
        setStatus("idle");
        toast.error(getErrorMessage(err));
        return false;
      }
    },
    [channel, purpose]
  );

  const verify = useCallback(
    async (to, code) => {
      setError(null);
      setStatus("verifying");
      try {
        const res = await otpService.verify({ to, code, channel, purpose });
        setToken(res?.verificationToken || null);
        setStatus("verified");
        return res;
      } catch (err) {
        setError(getErrorMessage(err));
        setStatus("sent");
        return null;
      }
    },
    [channel, purpose]
  );

  const reset = useCallback(() => {
    setStatus("idle");
    setError(null);
    setToken(null);
  }, []);

  return { status, cooldown, error, verificationToken, isVerified: status === "verified", canResend: cooldown <= 0 && status !== "sending", send, verify, reset };
}

export default useOtp;

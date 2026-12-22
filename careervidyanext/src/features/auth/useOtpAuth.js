"use client";
// OTP sign-up / login logic, shared by every place that asks a student to log in.
// UI components call send() then verify(); this hook talks to the services,
// stores the session and reports analytics.
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { authService } from "@/services";
import { getErrorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext.jsx";
import { getAuthSource, trackEvent } from "@/lib/analytics.js";
import { gtm } from "@/lib/gtm.js";

const RESEND_SECONDS = 30;

/** purpose: "register" | "login" */
export function useOtpAuth(purpose) {
  const { login } = useAuth();
  const [step, setStep] = useState("details"); // details -> otp
  const [target, setTarget] = useState(""); // email or phone the code went to
  const [cooldown, setCooldown] = useState(0);
  const [details, setDetails] = useState(null); // sign-up fields, sent again with the code

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const send = useCallback(
    async (emailOrPhone, extra = null) => {
      try {
        const contacts = purpose === "register" && extra ? { email: extra.email, mobileNumber: extra.mobileNumber } : {};
        const res = await authService.sendOtp(emailOrPhone, purpose, contacts);
        setTarget(emailOrPhone);
        if (extra) setDetails(extra);
        setStep("otp");
        setCooldown(RESEND_SECONDS);
        toast.success(res?.msg || res?.message || "OTP sent successfully");
        return true;
      } catch (err) {
        const fallback = purpose === "register" ? "This email / mobile may already be registered. Try logging in." : "Could not send OTP. Please try again.";
        toast.error(err?.response?.data?.msg || err?.response?.data?.message || fallback);
        return false;
      }
    },
    [purpose]
  );

  /** Checks the code (with the saved sign-up details, if any). Resolves to { student, role } or null. */
  const verify = useCallback(
    async (otp) => {
      try {
        // source = the page they signed up / logged in on + how the visit started (stored by the backend).
        const res = await authService.verifyOtp({ ...(details || {}), emailOrPhone: target, otp, purpose, source: getAuthSource() });
        const { accessToken, student } = res || {};
        if (!accessToken || !student) throw new Error("Unexpected response");
        login({ accessToken, user: student, role: student.role });
        const via = target.includes("@") ? "email" : "phone";
        trackEvent(purpose === "register" ? "register_click" : "login_click", { method: "otp", via });
        if (purpose === "register") gtm.signUp(via);
        else gtm.login(via);
        toast.success(purpose === "register" ? "Registration successful" : "Login successful");
        return { student, role: student.role };
      } catch (err) {
        toast.error(err?.response?.data?.msg || getErrorMessage(err, "Invalid OTP. Please try again."));
        return null;
      }
    },
    [login, purpose, target, details]
  );

  const back = useCallback(() => setStep("details"), []);

  return { step, target, details, cooldown, canResend: cooldown <= 0, send, verify, back, resend: () => send(target) };
}

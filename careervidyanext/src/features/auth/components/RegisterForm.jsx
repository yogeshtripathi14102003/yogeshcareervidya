"use client";
import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { Form, OtpField, PhoneField, SelectField, SubmitButton, TextField } from "@/components/forms";
import { useT } from "@/context/PreferencesContext.jsx";
import { GENDERS, REGISTER_DEFAULTS, otpSchema, registerSchema } from "../schemas.js";
import { useOtpAuth } from "../useOtpAuth.js";
import { useSignupOptions } from "../useSignupOptions.js";
import CouponField from "./CouponField.jsx";

/** Small green "No spam" tag inside the email / mobile boxes. */
function NoSpam({ children }) {
  const t = useT();
  return (
    <div className="cv-nospam relative">
      {children}
      <span className="pointer-events-none absolute right-3 top-[13px] inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700" aria-hidden="true">
        <Check size={11} strokeWidth={3} /> {t("No spam")}
      </span>
    </div>
  );
}

/** Fields whose options depend on other fields (course → specialization, state → city). */
function DetailsFields({ extraSubsidy }) {
  const t = useT();
  const { control, setValue, getValues } = useFormContext();
  const [course, state] = useWatch({ control, name: ["course", "state"] });
  const opts = useSignupOptions({ course, state });

  useEffect(() => setValue("branch", ""), [course, setValue]);
  useEffect(() => setValue("city", ""), [state, setValue]);
  // A university set before its option existed (coupon / page default while the list was
  // still loading) shows as empty in the <select>: set it again once the options are there.
  useEffect(() => {
    const current = getValues("university");
    if (current && opts.universities.some((u) => u.value === current)) setValue("university", current);
  }, [opts.universities, getValues, setValue]);
  // Same for a course passed in by the page (e.g. the course detail page).
  useEffect(() => {
    const current = getValues("course");
    const val = (o) => (typeof o === "string" ? o : o?.value);
    const match = current && opts.courses.find((o) => String(val(o)).toLowerCase() === String(current).toLowerCase());
    if (match) setValue("course", val(match));
  }, [opts.courses, getValues, setValue]);

  return (
    // Labels sit on the box border (styles at the bottom of this file). University is not asked:
    // a coupon fills it in by itself (CouponField) and it is still sent with the form.
    <div className="cv-notched grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2">
      <TextField name="name" label={t("Full name")} autoComplete="name" />
      <NoSpam><TextField name="email" type="email" label={t("Email")} autoComplete="email" /></NoSpam>
      <NoSpam><PhoneField name="mobileNumber" label={t("Mobile number")} required={false} /></NoSpam>
      <TextField name="dob" type="date" label={t("Date of birth")} max={new Date().toISOString().slice(0, 10)} />
      <SelectField name="gender" label={t("Gender")} options={GENDERS.map((g) => ({ ...g, label: t(g.label) }))} placeholder={t("Select")} />
      <SelectField name="subsidyCoupon" label={t("Subsidy")} options={extraSubsidy && !opts.subsidies.includes(extraSubsidy) ? [extraSubsidy, ...opts.subsidies] : opts.subsidies} placeholder={t("Select")} />
      <SelectField name="course" label={t("Course")} options={opts.courses} placeholder={opts.loading ? t("Loading…") : t("Select")} />
      <SelectField name="branch" label={t("Specialization")} options={opts.specializations} placeholder={course ? t("Select") : t("Choose a course first")} disabled={!course} />
      <CouponField courseId={opts.courseId} courses={opts.courses} className="sm:col-span-2" />
      <SelectField name="state" label={t("State")} options={opts.states} placeholder={t("Select")} />
      <SelectField name="city" label={t("City / District")} options={opts.districts} placeholder={state ? t("Select") : t("Choose a state first")} disabled={!state} />
      <TextField name="addresses" label={t("Full address")} className="sm:col-span-2" autoComplete="street-address" />
      <style jsx global>{`
        .cv-notched > div, .cv-notched .cv-nospam > div { position: relative; }
        .cv-notched label[for]:not([for="cv-coupon"]) {
          position: absolute; top: -8px; left: 10px; z-index: 2; margin: 0; padding: 0 5px;
          background: #fff; font-size: 11px; font-weight: 600; line-height: 16px; color: var(--cv-primary);
        }
        .cv-notched input:not([type="checkbox"]), .cv-notched select {
          height: 44px; border-radius: 10px; border-color: #e2e8f0; padding-left: 12px; font-size: 14px;
        }
        .cv-notched select { padding-right: 32px; }
        .cv-notched input::placeholder { font-size: 13px; }
        .cv-notched [role="alert"] { font-size: 11px; margin-top: 3px; }
        .cv-notched .flex.overflow-hidden { border-radius: 10px; border-color: #e2e8f0; font-size: 14px; }
        .cv-notched .flex.overflow-hidden input { height: 42px; }
        .cv-notched .cv-nospam input { padding-right: 84px; }
        .cv-notched .cv-nospam > span { top: 12px; right: 8px; font-size: 10px; padding: 1px 6px; }
        /* Phones: 16px text so iPhone Safari does not zoom in when a field is tapped. */
        @media (max-width: 639px) {
          .cv-notched input:not([type="checkbox"]), .cv-notched select, .cv-notched .flex.overflow-hidden { font-size: 16px; }
          .cv-notched input::placeholder { font-size: 14px; }
        }
      `}</style>
    </div>
  );
}

/** onStart: called when the details are submitted (analytics); onDone: after the code is verified. */
export default function RegisterForm({ defaults, onDone, onStart }) {
  const t = useT();
  const otp = useOtpAuth("register");

  if (otp.step === "otp") {
    return <OtpStep otp={otp} onDone={onDone} />;
  }

  return (
    <Form
      schema={registerSchema}
      defaultValues={{ ...REGISTER_DEFAULTS, ...defaults, ...(otp.details || {}) }}
      onSubmit={(values) => {
        onStart?.(values);
        return otp.send(values.email || values.mobileNumber, values);
      }}
    >
      <DetailsFields extraSubsidy={defaults?.subsidyCoupon} />
      <SubmitButton variant="accent">{t("Send OTP")}</SubmitButton>
      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
        <ShieldCheck size={13} className="text-emerald-600" /> {t("We never share your details. No spam.")}
      </p>
    </Form>
  );
}

/** Shared "enter the 6-digit code" step for register + login. */
export function OtpStep({ otp, onDone }) {
  const t = useT();
  return (
    <Form
      schema={otpSchema}
      defaultValues={{ otp: "" }}
      onSubmit={async ({ otp: code }) => {
        const result = await otp.verify(code);
        if (result) onDone?.(result);
      }}
    >
      <button type="button" onClick={otp.back} className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-primary">
        <ArrowLeft size={14} /> {t("Change details")}
      </button>
      <p className="text-sm text-slate-600">
        {t("Enter the 6-digit code sent to")} <strong className="text-slate-900">{otp.target}</strong>
      </p>
      <OtpField name="otp" label={t("Verification code")} />
      <SubmitButton>{t("Verify & continue")}</SubmitButton>
      <p className="text-center text-xs text-slate-500">
        {otp.canResend ? (
          <button type="button" onClick={otp.resend} className="font-semibold text-primary hover:underline">{t("Resend OTP")}</button>
        ) : (
          t("Resend OTP in {s}s", { s: otp.cooldown })
        )}
      </p>
    </Form>
  );
}

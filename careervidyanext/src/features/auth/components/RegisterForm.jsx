"use client";
import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Form, OtpField, PhoneField, SelectField, SubmitButton, TextField } from "@/components/forms";
import { useT } from "@/context/PreferencesContext.jsx";
import { GENDERS, REGISTER_DEFAULTS, otpSchema, registerSchema } from "../schemas.js";
import { useOtpAuth } from "../useOtpAuth.js";
import { useSignupOptions } from "../useSignupOptions.js";
import CouponField from "./CouponField.jsx";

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

  return (
    <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
      <TextField name="name" label={t("Full name")} required autoComplete="name" />
      <TextField name="email" type="email" label={t("Email")} required autoComplete="email" />
      <PhoneField name="mobileNumber" label={t("Mobile number")} />
      <TextField name="dob" type="date" label={t("Date of birth")} required max={new Date().toISOString().slice(0, 10)} />
      <SelectField name="gender" label={t("Gender")} required options={GENDERS.map((g) => ({ ...g, label: t(g.label) }))} placeholder={t("Select…")} />
      <SelectField name="subsidyCoupon" label={t("Subsidy")} required options={extraSubsidy && !opts.subsidies.includes(extraSubsidy) ? [extraSubsidy, ...opts.subsidies] : opts.subsidies} placeholder={t("Select…")} />
      <SelectField name="course" label={t("Course")} required options={opts.courses} placeholder={opts.loading ? t("Loading…") : t("Select…")} />
      <SelectField name="branch" label={t("Specialization")} required options={opts.specializations} placeholder={course ? t("Select…") : t("Choose a course first")} disabled={!course} />
      <SelectField name="university" label={t("University")} options={opts.universities} placeholder={t("Select… (optional)")} className="sm:col-span-2" />
      <CouponField courseId={opts.courseId} courses={opts.courses} className="sm:col-span-2" />
      <SelectField name="state" label={t("State")} required options={opts.states} placeholder={t("Select…")} />
      <SelectField name="city" label={t("City / District")} required options={opts.districts} placeholder={state ? t("Select…") : t("Choose a state first")} disabled={!state} />
      <TextField name="addresses" label={t("Full address")} required className="sm:col-span-2" autoComplete="street-address" />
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

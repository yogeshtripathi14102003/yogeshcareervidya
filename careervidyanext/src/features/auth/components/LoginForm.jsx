"use client";
import { useFormContext, useWatch } from "react-hook-form";
import { Mail, Smartphone } from "lucide-react";
import { Form, PhoneField, SubmitButton, TextField } from "@/components/forms";
import { useT } from "@/context/PreferencesContext.jsx";
import { loginSchema } from "../schemas.js";
import { useOtpAuth } from "../useOtpAuth.js";
import { OtpStep } from "./RegisterForm.jsx";

function ViaSwitch() {
  const t = useT();
  const { control, setValue, clearErrors } = useFormContext();
  const via = useWatch({ control, name: "via" });
  const pick = (v) => {
    setValue("via", v);
    clearErrors(["phone", "email"]);
  };
  const tab = (v, Icon, label) => (
    <button
      type="button"
      onClick={() => pick(v)}
      aria-pressed={via === v}
      className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition ${via === v ? "bg-white text-primary shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
    >
      <Icon size={15} /> {t(label)}
    </button>
  );
  return (
    <>
      <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
        {tab("phone", Smartphone, "Mobile number")}
        {tab("email", Mail, "Email")}
      </div>
      {via === "phone" ? (
        <PhoneField key="phone" name="phone" label={t("Mobile number")} />
      ) : (
        <TextField key="email" name="email" type="email" inputMode="email" label={t("Email")} required autoComplete="email" placeholder="you@example.com" />
      )}
    </>
  );
}

export default function LoginForm({ onDone }) {
  const t = useT();
  const otp = useOtpAuth("login");

  if (otp.step === "otp") return <OtpStep otp={otp} onDone={onDone} />;

  return (
    <Form
      schema={loginSchema}
      defaultValues={{ via: "phone", phone: "", email: "" }}
      onSubmit={({ via, phone, email }) => otp.send(via === "phone" ? phone.replace(/\D/g, "").slice(-10) : email.trim().toLowerCase())}
    >
      <ViaSwitch />
      <SubmitButton variant="accent">{t("Send OTP")}</SubmitButton>
    </Form>
  );
}

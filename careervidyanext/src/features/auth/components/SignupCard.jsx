"use client";
// The shared sign-up form as an in-page card (landing pages, course pages…).
// Same fields + OTP flow as the popup. Already logged in? Shows a short note instead.
//   <SignupCard title="Apply for Online MBA" />
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext.jsx";
import { useT } from "@/context/PreferencesContext.jsx";
import { dashboardPathFor } from "@/lib/auth/session.js";
import RegisterForm from "./RegisterForm.jsx";

export default function SignupCard({ title = "Get free counselling", subtitle, defaults, onDone, onStart, className = "" }) {
  const t = useT();
  const { user, role, dashboardPath } = useAuth();
  const done = onDone || ((r) => { window.location.href = dashboardPathFor(r?.role); });

  return (
    <div className={`w-full rounded-2xl border border-slate-200 bg-white p-5 text-left text-slate-800 shadow-xl sm:p-6 ${className}`}>
      {title && <h2 className="text-lg font-bold text-primary sm:text-xl">{t(title)}</h2>}
      {subtitle && <p className="mt-1 text-sm text-slate-500">{t(subtitle)}</p>}
      <div className="mt-4">
        {user ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <CheckCircle2 size={36} className="text-emerald-600" />
            <p className="text-sm text-slate-600">{t("You're already registered. Our counsellor will contact you soon.")}</p>
            <Link href={dashboardPath || dashboardPathFor(role)} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
              {t("Go to my dashboard")}
            </Link>
          </div>
        ) : (
          <RegisterForm defaults={defaults} onDone={done} onStart={onStart} />
        )}
      </div>
    </div>
  );
}

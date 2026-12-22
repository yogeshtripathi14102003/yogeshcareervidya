"use client";
// The single sign-up / login popup for the whole site. Open it from anywhere with
//   const { openAuth } = useAuthDialog();  openAuth({ mode: "register", defaults: { course } })
import { useEffect } from "react";
import Image from "next/image";
import { BadgeCheck, GraduationCap, Headset, X } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";
import { useLockBodyScroll } from "@/hooks/useDisclosure.js";
import { SITE } from "@/config/site.js";
import RegisterForm from "./RegisterForm.jsx";
import LoginForm from "./LoginForm.jsx";

const PERKS = [
  { icon: Headset, text: "Free 1:1 counselling with experts" },
  { icon: GraduationCap, text: "Compare 100+ UGC-approved universities" },
  { icon: BadgeCheck, text: "Exclusive subsidies & scholarships" },
];

export function AuthPanel({ mode, onModeChange, defaults, onDone }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 id="auth-title" className="text-xl font-bold text-slate-900">
          {mode === "login" ? t("Welcome back") : t("Create your free account")}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {mode === "login" ? t("Log in with a one-time code. No password needed.") : t("Get personalised course & university guidance.")}
        </p>
      </div>
      <div className="flex border-b border-slate-200" role="tablist">
        {["register", "login"].map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => onModeChange(m)}
            className={`-mb-px flex-1 border-b-2 pb-2.5 text-sm font-semibold transition ${mode === m ? "border-accent text-accent" : "border-transparent text-slate-500 hover:text-slate-700"}`}
          >
            {m === "login" ? t("Login") : t("Register")}
          </button>
        ))}
      </div>
      {mode === "login" ? <LoginForm key="login" onDone={onDone} /> : <RegisterForm key="register" defaults={defaults} onDone={onDone} />}
    </div>
  );
}

/** Brand panel + forms. Used inside the popup and on the /login and /signup pages. */
export function AuthCard({ mode, onModeChange, defaults, onDone, notice }) {
  const t = useT();
  return (
    <>
      <aside className="relative hidden w-[38%] shrink-0 flex-col justify-between overflow-hidden p-8 text-white md:flex" style={{ background: "var(--cv-grad-navy)" }}>
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/30 blur-3xl" />
          <div className="relative">
            <span className="inline-block rounded-xl bg-white px-3 py-2">
              <Image src={SITE.logo.src} alt={SITE.logo.alt} width={120} height={44} className="h-9 w-auto" />
            </span>
            <h3 className="mt-8 text-2xl font-bold leading-snug">{t("Your career, guided by experts.")}</h3>
            <ul className="mt-6 space-y-4">
              {PERKS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3 text-sm text-blue-100">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-orange-300"><Icon size={16} /></span>
                  <span className="pt-1.5">{t(text)}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="relative text-xs text-blue-200">{t("Trusted by 12,000+ alumni")}</p>
        </aside>

      <div className="flex-1 overflow-y-auto p-5 sm:p-8">
        {notice && <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{t(notice)}</p>}
        <AuthPanel mode={mode} onModeChange={onModeChange} defaults={defaults} onDone={onDone} />
      </div>
    </>
  );
}

export default function AuthDialog({ open, mode, onModeChange, defaults, onClose, onDone }) {
  const t = useT();
  useLockBodyScroll(open);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="auth-title" className="relative flex max-h-[95dvh] w-full max-w-4xl overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <button type="button" onClick={onClose} aria-label={t("Close")} className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200">
          <X size={18} />
        </button>

        <AuthCard mode={mode} onModeChange={onModeChange} defaults={defaults} onDone={onDone} />
      </div>
    </div>
  );
}

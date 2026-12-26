"use client";
// The single sign-up / login popup for the whole site. Open it from anywhere with
//   const { openAuth } = useAuthDialog();  openAuth({ mode: "register", defaults: { course } })
import { useEffect } from "react";
import Image from "next/image";
import { Check, X } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";
import { useLockBodyScroll } from "@/hooks/useDisclosure.js";
import RegisterForm from "./RegisterForm.jsx";
import LoginForm from "./LoginForm.jsx";

const BENEFITS = ["No-cost EMI options", "Government-approved universities", "Placement support", "Free counselling"];

/** White round logo with the orange ring. */
function CircleLogo({ size = 96 }) {
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white" style={{ width: size, height: size, border: "3px solid var(--cv-accent)", boxShadow: "0 4px 14px rgba(193, 83, 4, 0.25)" }}>
      <Image src="/images/n12.png" alt="Career Vidya" width={120} height={58} className="h-auto w-[86%] scale-110 object-contain" />
    </span>
  );
}

/** Dark brand panel: logo, #VidyaHaiTohSuccessHai, benefits, award photo. */
function BrandPanel() {
  const t = useT();
  return (
    <aside
      className="relative hidden w-[36%] shrink-0 flex-col justify-between overflow-hidden p-6 text-white lg:flex"
      style={{ background: "radial-gradient(circle at 85% 8%, rgba(240,138,60,0.35) 0%, transparent 50%), linear-gradient(160deg, #3d4c56 0%, #26323a 100%)" }}
    >
      <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "22px 22px" }} aria-hidden="true" />
      <div className="relative">
        <CircleLogo size={80} />
        <h3 className="mt-5 whitespace-nowrap text-[17px] font-bold leading-snug tracking-tight text-white">#VidyaHaiTohSuccessHai</h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-white/85">{t("Student's trusted education guidance platform.")}</p>
        <ul className="mt-5 space-y-2.5">
          {BENEFITS.map((b) => (
            <li key={b} className="flex items-start gap-2 text-[13px] text-white">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full" style={{ background: "#f08a3c" }}>
                <Check size={12} strokeWidth={3} style={{ color: "#26323a" }} aria-hidden="true" />
              </span>
              {t(b)}
            </li>
          ))}
        </ul>
      </div>
      <div className="relative mt-6 overflow-hidden rounded-2xl">
        <Image src="/images/sir.jpg" alt={t("CareerVidya receiving an education award")} width={320} height={200} className="h-auto max-h-[150px] w-full object-cover" />
      </div>
    </aside>
  );
}

/** Phones: a slim version of the brand panel above the form. */
function BrandStrip() {
  const t = useT();
  return (
    <div className="-mx-4 -mt-4 mb-4 flex items-center gap-2.5 px-4 py-3 text-white sm:-mx-6 sm:-mt-6 sm:px-6 lg:hidden" style={{ background: "linear-gradient(160deg, #3d4c56 0%, #26323a 100%)" }}>
      <CircleLogo size={44} />
      <div className="min-w-0 pr-8">
        <p className="text-[14px] font-bold leading-tight">#VidyaHaiTohSuccessHai</p>
        <p className="mt-0.5 text-[11px] text-white/80">{t("Student's trusted education guidance platform.")}</p>
      </div>
    </div>
  );
}

export function AuthPanel({ mode, onModeChange, defaults, onDone }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 id="auth-title" className="text-lg font-bold text-slate-900">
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
      <BrandPanel />

      <div className="flex-1 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
        <BrandStrip />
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
    <div className="fixed inset-0 z-[10000] flex items-stretch justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="auth-title" className="relative flex h-[100dvh] w-full max-w-[860px] overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[95dvh] sm:rounded-2xl">
        <button type="button" onClick={onClose} aria-label={t("Close")} className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200">
          <X size={18} />
        </button>

        <AuthCard mode={mode} onModeChange={onModeChange} defaults={defaults} onDone={onDone} />
      </div>
    </div>
  );
}

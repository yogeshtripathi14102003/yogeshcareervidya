"use client";
// Limited-time offer popup (course + university pages). Shows the latest
// offer once per session after 10s; "Get now" opens the site's one shared
// sign-up form with the offer coupon pre-filled.
import { memo, useCallback, useEffect, useState } from "react";
import { X, Zap } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { offerService } from "@/services";
import { useAuth } from "@/context/AuthContext.jsx";
import { useT } from "@/context/PreferencesContext.jsx";
import { useAuthDialog } from "@/features/auth";

const DISMISS_KEY = "offerPopupClosed";
const SHOW_AFTER_MS = 10_000;

const session = {
  dismissed: () => {
    try {
      return !!sessionStorage.getItem(DISMISS_KEY);
    } catch {
      return false;
    }
  },
  dismiss: () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  },
};

/** Latest still-valid offer, or null. */
function useCurrentOffer(enabled) {
  const { data } = useApiQuery(["offer", "current"], () => offerService.byType("offer"), {
    staleTime: 30 * 60 * 1000,
    enabled,
  });
  const list = Array.isArray(data) ? data : [];
  const latest = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
  return latest && new Date(latest.validTill) > new Date() ? latest : null;
}

/** Only this re-renders every second. */
const Countdown = memo(function Countdown({ validTill }) {
  const calc = useCallback(() => Math.max(Math.floor((new Date(validTill) - Date.now()) / 1000), 0), [validTill]);
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setLeft(calc()), 1000);
    return () => clearInterval(id);
  }, [calc]);
  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  return (
    <>
      {h}h : {m}m : {left % 60}s
    </>
  );
});

export default function DiscountPopup() {
  const t = useT();
  const { isAuthenticated } = useAuth();
  const { openAuth } = useAuthDialog();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => setMounted(true), []);
  const offer = useCurrentOffer(mounted && !isAuthenticated);

  const close = useCallback(() => {
    setOpen(false);
    session.dismiss();
  }, []);

  useEffect(() => {
    if (!offer || isAuthenticated || session.dismissed()) return;
    const id = setTimeout(() => setOpen(true), SHOW_AFTER_MS);
    return () => clearTimeout(id);
  }, [offer, isAuthenticated]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  if (!open || !offer) return null;

  const claim = () => {
    close();
    openAuth({ mode: "register", defaults: { subsidyCoupon: `${offer.couponCode} - ${offer.discountPercentage}%` } });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={t("Limited Period Offer")}>
      <div className="absolute inset-0 bg-slate-900/80" onClick={close} />

      <div
        className="relative w-full max-w-[400px] overflow-hidden rounded-3xl p-8 text-center shadow-2xl"
        style={{
          background:
            "radial-gradient(circle at 25% 0%, rgba(201,86,12,.3) 0%, transparent 45%), linear-gradient(180deg, var(--cv-navy) 0%, var(--cv-primary) 60%, var(--cv-accent) 100%)",
        }}
      >
        <button
          onClick={close}
          aria-label={t("Close")}
          className="absolute right-4 top-4 rounded-full bg-white/95 p-2 text-slate-800 transition hover:bg-accent hover:text-white"
        >
          <X size={16} />
        </button>

        <span className="mb-4 inline-block rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] !text-white">
          {t("Limited Period Offer")}
        </span>
        <h2 className="text-[36px] font-black uppercase italic leading-none tracking-tight !text-white">GetAdmission</h2>
        <p className="mb-8 mt-1.5 text-[10px] font-bold uppercase tracking-[0.25em] !text-white/80">{t("Empowering Your Future")}</p>

        <div className="mx-auto mb-8 flex w-full max-w-[280px] items-baseline justify-center rounded-2xl border border-white/10 bg-white/[0.08] px-8 py-5">
          <span className="text-[100px] font-black leading-none tracking-tighter !text-white">{offer.discountPercentage}</span>
          <div className="ml-2 flex flex-col items-start">
            <span className="text-[36px] font-black leading-none !text-orange-300">%</span>
            <span className="mt-1 text-[22px] font-black leading-none tracking-wide !text-white/90">OFF</span>
          </div>
        </div>

        <button
          onClick={claim}
          className="mx-auto flex w-full max-w-[200px] items-center justify-center gap-2 rounded-xl bg-white py-3.5 text-[15px] font-black uppercase tracking-wider text-accent shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.98]"
        >
          {t("Get now")} <Zap className="fill-current" size={16} />
        </button>

        <div className="mx-auto mt-8 inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-black/40 px-4 py-2">
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          <p className="text-[11px] font-bold uppercase tracking-wider !text-white/90">
            {t("Ends in")}: <span className="ml-1 font-mono text-[12px] font-black !text-white"><Countdown validTill={offer.validTill} /></span>
          </p>
        </div>
      </div>
    </div>
  );
}

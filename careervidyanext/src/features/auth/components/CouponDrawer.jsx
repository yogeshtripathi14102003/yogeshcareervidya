"use client";
// "Choose coupon" side panel, opened from "View all coupons" under the coupon box.
// With a course chosen it lists only that course's coupons (so only the universities
// teaching it); without one, every live coupon.
import { useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Building2, Clock, TicketPercent, X } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";
import { useApiQuery } from "@/hooks";
import { assetUrl } from "@/lib/api/assets.js";
import { couponService } from "@/services";

const logoOf = (u) => u?.universityImage || u?.logo || u?.logoUrl || u?.image || "";

function CouponCard({ c, onApply }) {
  const t = useT();
  const u = c.university;
  const src = logoOf(u);
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <p className="flex items-center justify-center gap-1 bg-[var(--cv-primary-light,#eef4ff)] px-2 py-1.5 text-[11px] font-semibold text-[var(--cv-primary)]">
        <Clock size={11} aria-hidden="true" />
        {c.daysLeft <= 1 ? t("Ends today") : t("{n} days left", { n: c.daysLeft })}
      </p>
      <div className="flex flex-1 flex-col items-center px-3 pb-3 pt-3 text-center">
        <span className="relative flex h-12 w-full items-center justify-center">
          {src ? (
            <Image src={assetUrl(src)} alt="" fill sizes="140px" className="object-contain" unoptimized />
          ) : (
            <Building2 size={28} className="text-slate-300" aria-hidden="true" />
          )}
        </span>
        <p className="mt-2 line-clamp-2 min-h-[34px] text-[12.5px] leading-snug text-slate-600">{u?.name || t("All universities")}</p>
        {c.course?.name && <p className="line-clamp-1 text-[11px] text-slate-400">{c.course.name}</p>}
        <p className="mt-2 text-[15px] font-bold text-slate-900">{c.label}</p>
        <button
          type="button"
          onClick={() => onApply(c.code)}
          className="mt-3 w-full rounded-lg bg-[var(--cv-primary)] py-2 text-[13px] font-semibold text-white transition hover:opacity-90"
        >
          {t("Apply code")}
        </button>
      </div>
    </li>
  );
}

export default function CouponDrawer({ open, onClose, courseId, courseName, onApply }) {
  const t = useT();
  const list = useApiQuery(
    ["coupons", "public", "all", courseId || ""],
    () => couponService.public({ ...(courseId && { course: courseId }), limit: 50 }).then((r) => r?.data || []),
    { enabled: open, staleTime: 60 * 1000 }
  );

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && (e.stopPropagation(), onClose());
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  const rows = list.data || [];

  return createPortal(
    <div className="fixed inset-0 z-[10020] flex justify-end bg-slate-950/40" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" aria-labelledby="cv-coupon-drawer-title" className="cv-drawer-in flex h-full w-full flex-col bg-slate-50 shadow-2xl sm:w-[440px]">
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5">
          <div className="min-w-0">
            <h2 id="cv-coupon-drawer-title" className="flex items-center gap-1.5 text-lg font-bold text-slate-900">
              <TicketPercent size={18} className="text-[var(--cv-accent-dark,#c2410c)]" aria-hidden="true" /> {t("Choose coupon")}
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">{courseName ? t("Coupons for {name}", { name: courseName }) : t("All available coupons")}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t("Close")} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100">
            <X size={17} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {list.isPending ? (
            <ul className="grid grid-cols-2 gap-3">{Array.from({ length: 6 }, (_, i) => <li key={i} className="h-56 animate-pulse rounded-xl bg-slate-200/70" />)}</ul>
          ) : list.isError ? (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{t("Could not load right now. Please refresh the page.")}</p>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-slate-500">
              <TicketPercent size={32} className="text-slate-300" aria-hidden="true" />
              {courseName ? t("No coupons for {name} right now.", { name: courseName }) : t("No coupons available right now.")}
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3">
              {rows.map((c) => <CouponCard key={c.code} c={c} onApply={(code) => { onApply(code); onClose(); }} />)}
            </ul>
          )}
        </div>
      </aside>
      <style>{`
        @keyframes cvDrawerIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        .cv-drawer-in { animation: cvDrawerIn .28s cubic-bezier(.2,.8,.2,1); }
        @media (prefers-reduced-motion: reduce) { .cv-drawer-in { animation: none; } }
      `}</style>
    </div>,
    document.body
  );
}

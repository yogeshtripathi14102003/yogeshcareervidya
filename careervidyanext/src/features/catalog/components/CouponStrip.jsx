"use client";
// Active coupons for this course / university (already in the page's linked data).
// Apply → sign-up form with the coupon (and so course + university) filled in;
// logged-in students get it saved on their profile.
import { useState } from "react";
import Link from "next/link";
import { BadgePercent, ChevronRight, Clock } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext.jsx";
import { useAuthDialog } from "@/features/auth";
import { getErrorMessage } from "@/lib/api";
import { useT } from "@/context/PreferencesContext.jsx";
import { couponService } from "@/services";

export default function CouponStrip({ coupons = [], title, moreHref = "/coupons" }) {
  const t = useT();
  const { isAuthenticated } = useAuth();
  const { openAuth } = useAuthDialog();
  const [busy, setBusy] = useState("");
  if (!coupons.length) return null;

  const apply = async (c) => {
    if (!isAuthenticated) {
      openAuth({ mode: "register", defaults: { couponCode: c.code, ...(c.university?._id && { university: String(c.university._id) }) } });
      return;
    }
    setBusy(c.code);
    try {
      await couponService.claim(c.code);
      toast.success(t("Coupon {code} saved to your profile. Your counsellor will apply it at admission.", { code: c.code }));
    } catch (err) {
      toast.error(getErrorMessage(err, t("Could not apply this coupon")));
    } finally {
      setBusy("");
    }
  };

  return (
    <section aria-labelledby="coupon-strip" className="mx-auto my-6 w-full max-w-[1400px] px-5 lg:w-[90%]">
      <div className="rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 to-white p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 id="coupon-strip" className="flex items-center gap-2 text-lg font-bold text-slate-900"><BadgePercent size={20} className="text-orange-600" /> {title || t("Available coupons")}</h2>
          <Link href={moreHref} className="inline-flex items-center text-xs font-semibold text-[var(--cv-primary)] hover:underline">{t("All coupons")} <ChevronRight size={14} /></Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c) => (
            <li key={c.code} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-orange-300 bg-white p-3">
              <div className="min-w-0">
                <p className="font-mono text-sm font-bold tracking-wider text-orange-700">{c.code}</p>
                <p className="truncate text-xs font-semibold text-slate-800">{c.label}</p>
                <p className="truncate text-[11px] text-slate-500">{[c.university?.name, c.course?.name].filter(Boolean).join(" · ")}</p>
                {c.daysLeft != null && <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500"><Clock size={11} /> {t("{n} days left", { n: c.daysLeft })}</p>}
              </div>
              <button type="button" disabled={busy === c.code} onClick={() => apply(c)} className="shrink-0 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-60">
                {busy === c.code ? "…" : t("Apply")}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

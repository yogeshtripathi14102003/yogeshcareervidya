"use client";
// "Coupons for <university>" strip on a university page. Shows nothing when the
// university has no active coupon. Apply → sign-up form with the coupon (and so
// its course + university) filled in; logged-in students get it on their profile.
import { useState } from "react";
import Link from "next/link";
import { BadgePercent, ChevronRight, Clock } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext.jsx";
import { useAuthDialog } from "@/features/auth";
import { useApiQuery } from "@/hooks";
import { getErrorMessage } from "@/lib/api";
import { couponService } from "@/services";

export default function UniversityCoupons({ universityId, universityName, slug }) {
  const { isAuthenticated } = useAuth();
  const { openAuth } = useAuthDialog();
  const [busy, setBusy] = useState("");
  const q = useApiQuery(
    ["coupons", "public", "university", universityId],
    () => couponService.public({ university: universityId, limit: 6 }).then((r) => r?.data || []),
    { enabled: !!universityId, staleTime: 5 * 60 * 1000 }
  );
  const coupons = q.data || [];
  if (!coupons.length) return null;

  const apply = async (c) => {
    if (!isAuthenticated) {
      openAuth({ mode: "register", defaults: { couponCode: c.code, university: String(universityId) } });
      return;
    }
    setBusy(c.code);
    try {
      await couponService.claim(c.code);
      toast.success(`Coupon ${c.code} saved to your profile. Your counsellor will apply it at admission.`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not apply this coupon"));
    } finally {
      setBusy("");
    }
  };

  return (
    <section aria-labelledby="uni-coupons-heading" className="mx-auto my-6 w-full max-w-[1400px] px-5 lg:w-[90%]">
      <div className="rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 to-white p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="uni-coupons-heading" className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <BadgePercent size={20} className="text-orange-600" /> Coupons for {universityName}
            </h2>
            <p className="text-xs text-slate-500">Apply a coupon while signing up — your counsellor applies the discount at admission.</p>
          </div>
          <Link href={`/coupons${slug ? `?university=${encodeURIComponent(slug)}` : ""}`} className="inline-flex items-center text-xs font-semibold text-primary hover:underline">
            All coupons <ChevronRight size={14} />
          </Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c) => (
            <li key={c.code} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-orange-300 bg-white p-3">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-orange-700">{c.label}</p>
                <p className="truncate text-xs text-slate-600">{c.course?.title || c.course?.name || "All courses"}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                  <span className="font-mono font-semibold tracking-wider text-slate-600">{c.code}</span>
                  {c.daysLeft != null && (
                    <>
                      · <Clock size={11} /> {c.daysLeft} {c.daysLeft === 1 ? "day" : "days"} left
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => apply(c)}
                disabled={busy === c.code}
                className="shrink-0 rounded-lg bg-[var(--cv-accent)] px-3 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
              >
                {busy === c.code ? "Applying…" : "Apply"}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

"use client";
// Coupon box for the sign-up form.
//  - Apply a code → its course + university are filled in for the student.
//  - Course + university chosen → the coupons available for that pair are offered.
//  - Course / university changed to something the coupon is not for → coupon removed.
// The server checks the code again when the account is created.
import { useCallback, useEffect, useRef, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { BadgePercent, Check, ChevronRight, Loader2, TicketPercent, X } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";
import { useApiQuery } from "@/hooks";
import { getErrorMessage } from "@/lib/api";
import { couponService } from "@/services";
import CouponDrawer from "./CouponDrawer.jsx";

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "");
const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

export default function CouponField({ courseId, courses = [], className = "" }) {
  const t = useT();
  const { control, setValue, getValues } = useFormContext();
  const [course, university, code] = useWatch({ control, name: ["course", "university", "couponCode"] });
  const [input, setInput] = useState(code || "");
  const [state, setState] = useState({ status: "idle", coupon: null, message: "" });
  const [drawer, setDrawer] = useState(false);
  const applying = useRef(false);

  const apply = useCallback(
    async (raw) => {
      const value = String(raw || "").trim().toUpperCase();
      if (!value) return;
      setState({ status: "checking", coupon: null, message: "" });
      try {
        const coupon = await couponService.lookup(value);
        applying.current = true; // the course/university changes below come from the coupon
        const courseName = coupon.course?.name;
        if (courseName) {
          const match = courses.find((c) => same(c, courseName));
          if (match && !same(getValues("course"), match)) setValue("course", match, { shouldValidate: true });
        }
        if (coupon.university?._id) setValue("university", String(coupon.university._id), { shouldValidate: true });
        setValue("couponCode", coupon.code, { shouldValidate: true });
        setInput(coupon.code);
        setState({ status: "applied", coupon, message: "" });
        setTimeout(() => (applying.current = false), 0);
      } catch (err) {
        setValue("couponCode", "", { shouldValidate: false });
        setState({ status: "error", coupon: null, message: getErrorMessage(err, t("This coupon code is invalid or has expired")) });
      }
    },
    [courses, getValues, setValue, t]
  );

  const remove = useCallback((message = "") => {
    setValue("couponCode", "");
    setInput("");
    setState({ status: message ? "error" : "idle", coupon: null, message });
  }, [setValue]);

  // Arriving with a code (e.g. "Apply coupon" on the coupons page): check it once the course list is in.
  const autoTried = useRef(false);
  useEffect(() => {
    if (autoTried.current || !code || !courses.length) return;
    autoTried.current = true;
    apply(code);
  }, [code, courses.length, apply]);

  // Student picked another course / university than the coupon is for → drop the coupon.
  useEffect(() => {
    const c = state.coupon;
    if (state.status !== "applied" || !c || applying.current) return;
    const wrongCourse = c.course?.name && course && !same(course, c.course.name);
    const wrongUni = c.university?._id && university && String(university) !== String(c.university._id);
    if (wrongCourse || wrongUni) {
      remove(t("Coupon {code} was removed: it is only for {what}.", { code: c.code, what: [c.course?.name, c.university?.name].filter(Boolean).join(" · ") }));
    }
  }, [course, university, state, remove, t]);

  // Coupons on offer for the chosen course + university.
  const showSuggestions = state.status !== "applied" && !!courseId;
  const suggestions = useApiQuery(
    ["coupons", "public", courseId, university || ""],
    () => couponService.public({ course: courseId, ...(university && { university }), limit: 5 }).then((r) => r?.data || []),
    { enabled: showSuggestions, staleTime: 60 * 1000 }
  );

  const c = state.coupon;
  return (
    <div className={`relative rounded-xl border border-dashed border-orange-300 bg-white px-3 pb-2.5 pt-3.5 ${className}`}>
      <label htmlFor="cv-coupon" className="absolute -top-[9px] left-3 z-[2] m-0 flex items-center gap-1 bg-white px-1.5 text-[11px] font-semibold leading-[16px] text-[var(--cv-accent-dark,#c2410c)]">
        <TicketPercent size={13} /> {t("Coupon")} <span className="font-normal text-slate-400">({t("optional")})</span>
      </label>

      {state.status === "applied" && c ? (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
          <div className="min-w-0 text-xs text-emerald-800">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Check size={15} /> {c.code} · {c.label}
            </p>
            <p className="mt-0.5">
              {[c.course?.name, c.university?.name].filter(Boolean).join(" · ")}
              {c.validUntil && <> · {t("valid till")} {fmtDate(c.validUntil)}</>}
            </p>
            <p className="mt-0.5 text-emerald-700/80">{t("Your counsellor will apply this discount at admission.")}</p>
          </div>
          <button type="button" onClick={() => remove()} className="shrink-0 rounded-md p-1 text-emerald-700 hover:bg-emerald-100" aria-label={t("Remove coupon")}>
            <X size={15} />
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <input
              id="cv-coupon"
              value={input}
              onChange={(e) => {
                const v = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 30);
                setInput(v);
                setValue("couponCode", "", { shouldValidate: false }); // only an applied code is sent
                if (state.status === "error") setState({ status: "idle", coupon: null, message: "" });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault(); // don't submit the whole form
                  apply(input);
                }
              }}
              placeholder={t("e.g. CV7K2M9Q")}
              autoComplete="off"
              className="!h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm uppercase tracking-wider outline-none focus:border-[var(--cv-primary)] focus:ring-2 focus:ring-[var(--cv-primary)]/15"
            />
            <button
              type="button"
              onClick={() => apply(input)}
              disabled={!input || state.status === "checking"}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--cv-accent)] px-4 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {state.status === "checking" && <Loader2 size={14} className="animate-spin" />} {t("Apply")}
            </button>
          </div>
          {state.message && <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">{state.message}</p>}
          <div className="mt-1.5 flex justify-end">
            <button type="button" onClick={() => setDrawer(true)} className="inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--cv-primary)] underline-offset-2 hover:underline">
              {t("View all coupons")} <ChevronRight size={13} aria-hidden="true" />
            </button>
          </div>

          {showSuggestions && (suggestions.data || []).length > 0 && (
            <div className="mt-2">
              <p className="mb-1 text-[11px] font-semibold text-slate-500">{t("Coupons available for this course")}</p>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.data.map((s) => (
                  <button
                    key={s.code}
                    type="button"
                    onClick={() => apply(s.code)}
                    className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-white px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-50"
                  >
                    <BadgePercent size={12} /> {s.code} · {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      <CouponDrawer open={drawer} onClose={() => setDrawer(false)} courseId={courseId} courseName={course} onApply={apply} />
    </div>
  );
}

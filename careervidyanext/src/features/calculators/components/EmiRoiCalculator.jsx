"use client";
// Course EMI & ROI calculator. Pick a course → pick a university → its fees and
// duration fill in from the catalog → see the monthly EMI and the payback.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Calculator, IndianRupee, Info, TrendingUp } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { useT } from "@/context/PreferencesContext.jsx";
import { catalogService } from "@/services";
import { useApplyAction } from "@/features/auth";
import Breadcrumbs from "@/components/seo/Breadcrumbs.jsx";
import { durationMonths, emi, monthsLabel, roi, rupees, schedule } from "../finance.js";

const RATES = [
  { value: 0, label: "No-cost EMI (0%)" },
  { value: 10.5, label: "Education loan (10.5%)" },
  { value: 14, label: "Personal loan (14%)" },
];
const TENURES = [3, 6, 9, 12, 18, 24, 36, 48, 60];
const LAKH = 100000;

const Box = ({ title, icon: Icon, children, className = "" }) => (
  <section className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
    {title && <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">{Icon && <Icon size={18} className="text-[var(--cv-primary)]" aria-hidden="true" />}{title}</h2>}
    {children}
  </section>
);

function Slider({ label, value, onChange, min, max, step = 1, format, hint, id }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-slate-700">{label}</label>
        <span className="text-sm font-bold text-[var(--cv-primary)]">{format ? format(value) : value}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--cv-primary)]" />
      {hint && <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}

const sel = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[var(--cv-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--cv-primary)]/20";
const num = "w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[var(--cv-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--cv-primary)]/20";

export default function EmiRoiCalculator() {
  const t = useT();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [courseSlug, setCourseSlug] = useState(params.get("course") || "");
  const [uniSlug, setUniSlug] = useState(params.get("university") || "");
  const [fees, setFees] = useState(Number(params.get("fees")) || 0);
  const [down, setDown] = useState(0); // % paid upfront
  const [rate, setRate] = useState(0);
  const [months, setMonths] = useState(24);
  const [current, setCurrent] = useState("");
  const [expected, setExpected] = useState("");

  const courses = useApiQuery(["catalog", "courses", "all"], () => catalogService.courses({ limit: 60, sort: "name" }), { staleTime: 10 * 60 * 1000 });
  const unis = useApiQuery(["catalog", "universities", "emi", courseSlug], () => catalogService.universities({ course: courseSlug, sort: "fees-asc", limit: 60 }), { enabled: !!courseSlug, staleTime: 5 * 60 * 1000 });

  const courseList = useMemo(() => courses.data?.data || [], [courses.data]);
  const uniList = useMemo(() => unis.data?.data || [], [unis.data]);
  const course = courseList.find((c) => c.slug === courseSlug);
  const uni = uniList.find((u) => u.slug === uniSlug);
  const offering = uni?.offering;
  const feeRange = offering?.fees?.amountMax && offering.fees.amountMax !== offering.fees.amount ? offering.fees : null;

  // A new course / university choice fills in its fees and duration
  // (only when the choice changes, so a typed amount is not overwritten).
  const offAmount = offering?.fees?.amount || 0;
  const durText = (uni && offering?.duration) || course?.duration || "";
  useEffect(() => {
    if (uniSlug && offAmount) setFees(Math.round(offAmount));
  }, [uniSlug, offAmount]);
  useEffect(() => {
    if (courseSlug) setMonths(Math.min(60, Math.max(3, durationMonths(durText, 24))));
  }, [courseSlug, uniSlug, durText]);

  // Keep the choice in the URL so it can be shared.
  useEffect(() => {
    const q = new URLSearchParams();
    if (courseSlug) q.set("course", courseSlug);
    if (uniSlug) q.set("university", uniSlug);
    const next = q.toString();
    if (next !== params.toString()) router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseSlug, uniSlug]);

  const courseMonths = durationMonths(offering?.duration || course?.duration, 0);
  const upfront = Math.round((fees * down) / 100);
  const loan = Math.max(0, fees - upfront);
  const monthly = emi(loan, rate, months);
  const totalPaid = monthly * months;
  const interest = Math.max(0, totalPaid - loan);
  const totalCost = upfront + totalPaid;
  const plan = useMemo(() => schedule(loan, rate, months), [loan, rate, months]);
  const r = roi({ cost: totalCost, currentSalary: Number(current) * LAKH, expectedSalary: Number(expected) * LAKH });
  const apply = useApplyAction({ defaults: { course: course?.name } });
  const tenures = [...new Set([...TENURES, courseMonths].filter((m) => m >= 3 && m <= 60))].sort((a, b) => a - b);
  const principalPct = totalPaid ? (loan / totalPaid) * 100 : 100;

  return (
    <main className="bg-slate-50/60 pb-16">
      <div className="mx-auto w-full max-w-[1300px] px-4 pt-4 sm:px-6">
        <Breadcrumbs items={[{ name: t("EMI & ROI calculator"), path: "/emi-calculator" }]} />
        <header className="mt-3">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900 sm:text-3xl"><Calculator className="text-[var(--cv-primary)]" aria-hidden="true" /> {t("Course EMI & ROI calculator")}</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600 sm:text-base">{t("Choose a course and university — the fees fill in automatically. See your monthly EMI for the course duration and how soon the course pays for itself.")}</p>
        </header>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
          {/* ───────── Inputs ───────── */}
          <div className="space-y-5">
            <Box title={t("1. Course & university")} icon={IndianRupee}>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold text-slate-700">{t("Course")}</span>
                  <select value={courseSlug} onChange={(e) => { setCourseSlug(e.target.value); setUniSlug(""); }} className={sel} disabled={courses.isLoading}>
                    <option value="">{courses.isLoading ? t("Loading…") : t("Select a course")}</option>
                    {courseList.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold text-slate-700">{t("University")}</span>
                  <select value={uniSlug} onChange={(e) => setUniSlug(e.target.value)} className={sel} disabled={!courseSlug || unis.isLoading}>
                    <option value="">{!courseSlug ? t("Choose the course first") : unis.isLoading ? t("Loading…") : t("Select a university ({n})", { n: uniList.length })}</option>
                    {uniList.map((u) => (
                      <option key={u.slug} value={u.slug}>{u.name}{u.offering?.fees?.amount ? ` — ${rupees(u.offering.fees.amount)}` : ""}</option>
                    ))}
                  </select>
                </label>
              </div>

              {uni && (
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <Link href={`/university/${uni.slug}`} className="font-semibold text-[var(--cv-primary)] hover:underline">{uni.name}</Link>
                  {offering?.fees?.total && <span>{t("Fees")}: <b className="text-slate-800">{offering.fees.total}</b></span>}
                  {offering?.duration && <span>{t("Duration")}: <b className="text-slate-800">{offering.duration}</b></span>}
                  {offering?.fees?.perSemester && <span>{t("Per semester")}: <b className="text-slate-800">{offering.fees.perSemester}</b></span>}
                  {offering?.fees?.emiFrom && <span>{t("EMI from")}: <b className="text-slate-800">{offering.fees.emiFrom}</b></span>}
                </div>
              )}

              <label className="mt-4 block">
                <span className="mb-1 block text-sm font-semibold text-slate-700">{t("Total course fees (₹)")}</span>
                <input type="number" inputMode="numeric" min={0} step={1000} value={fees || ""} onChange={(e) => setFees(Math.max(0, Number(e.target.value) || 0))} placeholder="150000" className={num} />
                <span className="mt-0.5 block text-[11px] text-slate-500">
                  {feeRange ? t("Fees vary from {a} to {b} — using the lowest. Change it if needed.", { a: rupees(feeRange.amount), b: rupees(feeRange.amountMax) }) : uni ? t("Filled from the university's fees. You can change it.") : t("Pick a university to fill this in, or type any amount.")}
                </span>
              </label>
            </Box>

            <Box title={t("2. EMI plan")} icon={Calculator}>
              <div className="space-y-5">
                <Slider id="down" label={t("Down payment")} value={down} onChange={setDown} min={0} max={50} step={5} format={(v) => `${v}% · ${rupees(upfront)}`} />
                <div>
                  <p className="mb-1.5 text-sm font-semibold text-slate-700">{t("Interest rate")}</p>
                  <div className="flex flex-wrap gap-2">
                    {RATES.map((o) => (
                      <button key={o.value} type="button" onClick={() => setRate(o.value)} aria-pressed={rate === o.value} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${rate === o.value ? "border-[var(--cv-primary)] bg-[var(--cv-primary)] text-white" : "border-slate-300 text-slate-700 hover:border-[var(--cv-primary)]"}`}>{t(o.label)}</button>
                    ))}
                  </div>
                  <div className="mt-3"><Slider id="rate" label={t("Custom rate (yearly)")} value={rate} onChange={setRate} min={0} max={24} step={0.5} format={(v) => `${v}%`} /></div>
                </div>
                <div>
                  <p className="mb-1.5 text-sm font-semibold text-slate-700">{t("Pay over")}</p>
                  <div className="flex flex-wrap gap-2">
                    {tenures.map((m) => (
                      <button key={m} type="button" onClick={() => setMonths(m)} aria-pressed={months === m} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${months === m ? "border-[var(--cv-primary)] bg-[var(--cv-primary)] text-white" : "border-slate-300 text-slate-700 hover:border-[var(--cv-primary)]"}`}>
                        {m} {t("months")}{m === courseMonths ? ` · ${t("course duration")}` : ""}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Box>

            <Box title={t("3. Return on investment")} icon={TrendingUp}>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold text-slate-700">{t("Current salary (₹ lakh / year)")}</span>
                  <input type="number" inputMode="decimal" min={0} step={0.5} value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="3.5" className={num} />
                  <span className="mt-0.5 block text-[11px] text-slate-500">{t("Enter 0 if you are not working yet.")}</span>
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold text-slate-700">{t("Expected salary after the course (₹ lakh / year)")}</span>
                  <input type="number" inputMode="decimal" min={0} step={0.5} value={expected} onChange={(e) => setExpected(e.target.value)} placeholder="6" className={num} />
                </label>
              </div>
              {r ? (
                <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    [t("Extra per year"), rupees(r.gainPerYear)],
                    [t("Pays back in"), monthsLabel(r.paybackMonths)],
                    [t("Gain in {n} years", { n: r.years }), rupees(r.net)],
                    [t("Return"), `${Math.round(r.pct)}% · ${r.multiple.toFixed(1)}×`],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-emerald-50 p-3"><dt className="text-xs text-emerald-800">{k}</dt><dd className="mt-0.5 font-bold text-emerald-900">{v}</dd></div>
                  ))}
                </dl>
              ) : (
                <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500"><Info size={14} className="mt-0.5 shrink-0" /> {t("Enter the fees and a higher expected salary to see when the course pays for itself.")}</p>
              )}
              <p className="mt-3 text-[11px] text-slate-400">{t("Estimate only. Salary after the course depends on your experience, skills and the job market.")}</p>
            </Box>
          </div>

          {/* ───────── Result ───────── */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Box className="border-[var(--cv-primary)]/30">
              <p className="text-sm font-semibold text-slate-500">{t("Your monthly EMI")}</p>
              <p className="mt-1 text-4xl font-extrabold text-[var(--cv-primary)]" aria-live="polite">{fees ? rupees(monthly) : "—"}</p>
              <p className="mt-1 text-xs text-slate-500">{fees ? t("for {n} months at {r}% a year", { n: months, r: rate }) : t("Enter the course fees to begin")}</p>

              {fees > 0 && (
                <>
                  <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-amber-200" role="img" aria-label={t("Principal {a}, interest {b}", { a: rupees(loan), b: rupees(interest) })}>
                    <span className="bg-[var(--cv-primary)]" style={{ width: `${principalPct}%` }} />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[var(--cv-primary)]" /> {t("Loan amount")}</span>
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-300" /> {t("Interest")}</span>
                  </div>
                  <dl className="mt-4 divide-y divide-slate-100 text-sm">
                    {[
                      [t("Course fees"), rupees(fees)],
                      [t("Down payment"), rupees(upfront)],
                      [t("Loan amount"), rupees(loan)],
                      [t("Total interest"), rupees(interest)],
                      [t("Total you pay"), rupees(totalCost)],
                    ].map(([k, v], i) => (
                      <div key={k} className={`flex justify-between py-2 ${i === 4 ? "font-bold text-slate-900" : "text-slate-600"}`}><dt>{k}</dt><dd>{v}</dd></div>
                    ))}
                  </dl>
                  {courseMonths > 0 && months > courseMonths && <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">{t("You will keep paying {n} months after the course ends.", { n: months - courseMonths })}</p>}
                </>
              )}
              <button type="button" onClick={apply} className="mt-4 w-full rounded-xl bg-[var(--cv-primary)] px-4 py-3 text-sm font-bold text-white hover:opacity-90">{t("Get EMI options from a counsellor")}</button>
              {course && <Link href={`/course/${course.slug}`} className="mt-2 block text-center text-xs font-semibold text-[var(--cv-primary)] hover:underline">{t("View {name} details", { name: course.name })} →</Link>}
            </Box>
          </div>
        </div>

        {fees > 0 && plan.length > 0 && (
          <Box title={t("Year-wise payment plan")} className="mt-5">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>{[t("Year"), t("Months"), t("You pay"), t("Principal"), t("Interest"), t("Balance left")].map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {plan.map((y) => (
                    <tr key={y.year}>
                      <td className="px-3 py-2 font-semibold text-slate-800">{y.year}</td>
                      <td className="px-3 py-2 text-slate-600">{y.months}</td>
                      <td className="px-3 py-2 text-slate-800">{rupees(y.paid)}</td>
                      <td className="px-3 py-2 text-slate-600">{rupees(y.principal)}</td>
                      <td className="px-3 py-2 text-slate-600">{rupees(y.interest)}</td>
                      <td className="px-3 py-2 text-slate-600">{rupees(y.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Box>
        )}
      </div>
    </main>
  );
}

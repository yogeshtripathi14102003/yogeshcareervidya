"use client";
// Course page: every specialization as a card that opens its own page
// (/course/<course>/<specialization>), with how many universities teach it.
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";

const FIRST = 16; // 4 rows of 4 on a computer
const key = (s) => String(s || "").replace(/<[^>]*>/g, "").trim().toLowerCase();

export default function CourseSpecializations({ courseName, specializations = [], legacy = [] }) {
  const t = useT();
  const [all, setAll] = useState(false);
  // Older names typed on the course form that have no page yet still show (without a link).
  const known = new Set(specializations.map((s) => key(s.name)));
  const extra = legacy.filter((n) => typeof n === "string" && key(n) && !known.has(key(n)));
  const list = all ? specializations : specializations.slice(0, FIRST);
  if (!specializations.length && !extra.length) return null;

  return (
    <section aria-labelledby="course-specs" className="w-full bg-[#F5F7FA] py-8 md:py-10">
      <div className="mx-auto max-w-[1800px] px-4 sm:px-6 lg:w-[90%]">
        <h2 id="course-specs" className="text-2xl font-bold text-slate-900 sm:text-3xl">
          <span className="text-[var(--cv-primary)]">{t("Top Specializations")}</span> {t("in {name}", { name: courseName })}
        </h2>
        <p className="mb-5 mt-1 text-sm text-slate-500">{t("Open a specialization to see its careers, skills, fees and the universities that teach it.")}</p>
        {list.length > 0 && (
          <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((sp) => (
              <li key={sp.slug}>
                <Link
                  href={sp.url}
                  title={sp.universities > 0 ? `${sp.name} · ${sp.universities} ${t("universities")}` : sp.name}
                  className="group flex h-full min-h-[76px] items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.07)] transition hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(15,23,42,0.12)]"
                >
                  <span className="min-w-0 text-[15px] font-medium leading-snug text-[var(--cv-primary)] underline decoration-1 underline-offset-2 group-hover:decoration-2">
                    {sp.name}
                  </span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cv-primary)]/10 text-[var(--cv-primary)] transition group-hover:bg-[var(--cv-primary)] group-hover:text-white" aria-hidden="true">
                    <ArrowUpRight size={18} strokeWidth={2.4} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {specializations.length > FIRST && (
          <div className="mt-6 flex justify-center">
            <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cv-primary)]/10 px-5 py-2.5 text-sm font-semibold text-[var(--cv-primary)] shadow-sm transition hover:bg-[var(--cv-primary)] hover:text-white">
              {all ? t("Show fewer") : <>{t("View All")} <ArrowRight size={15} aria-hidden="true" /></>}
            </button>
          </div>
        )}
        {extra.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {extra.map((n) => <li key={n} className="rounded-full bg-white px-3 py-1 text-sm text-slate-700 shadow-sm">{n.replace(/<[^>]*>/g, "")}</li>)}
          </ul>
        )}
      </div>
    </section>
  );
}

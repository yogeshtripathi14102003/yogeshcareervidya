"use client";
// Course page: every specialization as a card that opens its own page
// (/course/<course>/<specialization>), with how many universities teach it.
import { useState } from "react";
import { useT } from "@/context/PreferencesContext.jsx";
import { SpecializationCard } from "./Cards.jsx";

const FIRST = 12;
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
    <section aria-labelledby="course-specs" className="w-full py-8 md:py-10">
      <div className="mx-auto max-w-[1800px] px-4 sm:px-6 lg:w-[90%]">
        <h2 id="course-specs" className="text-2xl font-bold text-[#002147]">{t("Top specializations for {name}", { name: courseName })}</h2>
        <p className="mb-5 mt-1 text-sm text-slate-500">{t("Open a specialization to see its careers, skills, fees and the universities that teach it.")}</p>
        {list.length > 0 && (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((s) => <li key={s.slug}><SpecializationCard s={s} /></li>)}
          </ul>
        )}
        {specializations.length > FIRST && (
          <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="mt-4 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-[var(--cv-primary)] hover:text-[var(--cv-primary)]">
            {all ? t("Show fewer") : t("Show all {n} specializations", { n: specializations.length })}
          </button>
        )}
        {extra.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {extra.map((n) => <li key={n} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">{n.replace(/<[^>]*>/g, "")}</li>)}
          </ul>
        )}
      </div>
    </section>
  );
}

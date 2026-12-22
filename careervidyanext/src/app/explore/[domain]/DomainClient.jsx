"use client";
import Link from "next/link";
import { useApiQuery } from "@/hooks";
import Breadcrumbs from "@/components/seo/Breadcrumbs.jsx";
import { useT } from "@/context/PreferencesContext.jsx";
import { catalogService } from "@/services";
import SearchBar from "@/features/catalog/components/SearchBar.jsx";
import UniversityFinder from "@/features/catalog/components/UniversityFinder.jsx";
import { CourseCard, SpecializationCard } from "@/features/catalog/components/Cards.jsx";

export default function DomainClient({ domain, domains }) {
  const t = useT();
  const specs = useApiQuery(["catalog", "specializations", "domain", domain.slug], () => catalogService.specializations({ domain: domain.slug, limit: 24 }), { staleTime: 5 * 60 * 1000 });
  const levels = [...new Set(domain.courses.map((c) => c.level).filter(Boolean))];

  return (
    <main className="bg-slate-50/50 pb-16">
      <div className="mx-auto w-full max-w-[1400px] px-5 pt-4 lg:w-[90%]">
        <Breadcrumbs items={[{ name: t("Explore"), path: "/explore" }, { name: domain.name }]} />
        <header className="mt-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-4xl">{t("Online {name} courses", { name: domain.name })}</h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600 sm:text-base">
            {domain.description || t("Compare {n} courses, their specializations and the universities that offer them — fees, approvals and duration side by side.", { n: domain.courseCount })}
          </p>
          <div className="mt-4 max-w-2xl"><SearchBar variant="page" domain={domain.slug} placeholder={t("Search in {name}…", { name: domain.name })} /></div>
          <nav aria-label={t("Domains")} className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {domains.map((d) => (
              <Link key={d.slug} href={`/explore/${d.slug}`} aria-current={d.slug === domain.slug ? "page" : undefined} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${d.slug === domain.slug ? "border-[var(--cv-primary)] bg-[var(--cv-primary)] text-white" : "border-slate-300 bg-white text-slate-700 hover:border-[var(--cv-primary)]"}`}>
                {d.name} <span className="opacity-70">({d.courseCount})</span>
              </Link>
            ))}
          </nav>
        </header>
      </div>

      {levels.map((level) => (
        <section key={level} aria-labelledby={`lvl-${level}`} className="mx-auto my-8 w-full max-w-[1400px] px-5 lg:w-[90%]">
          <h2 id={`lvl-${level}`} className="mb-3 text-xl font-bold text-slate-900">{t("{level} courses", { level })}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {domain.courses.filter((c) => c.level === level).map((c) => <li key={c.slug}><CourseCard c={c} /></li>)}
          </ul>
        </section>
      ))}
      {domain.courses.some((c) => !c.level) && (
        <section className="mx-auto my-8 w-full max-w-[1400px] px-5 lg:w-[90%]">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{domain.courses.filter((c) => !c.level).map((c) => <li key={c.slug}><CourseCard c={c} /></li>)}</ul>
        </section>
      )}

      {(specs.data?.data || []).length > 0 && (
        <section aria-labelledby="dom-specs" className="mx-auto my-8 w-full max-w-[1400px] px-5 lg:w-[90%]">
          <h2 id="dom-specs" className="mb-3 text-xl font-bold text-slate-900">{t("Popular specializations")}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {specs.data.data.map((s) => <li key={s._id}><SpecializationCard s={s} courseName={s.course.name} /></li>)}
          </ul>
        </section>
      )}

      <UniversityFinder domain={domain.slug} syncUrl title={t("Universities for {name}", { name: domain.name })} />
    </main>
  );
}

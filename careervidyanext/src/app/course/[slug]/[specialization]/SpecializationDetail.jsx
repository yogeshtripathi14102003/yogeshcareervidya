"use client";
// Specialization page body. Blocks can be reordered / hidden and new sections added
// from the admin page builder (layout + sections on the specialization record).
import Link from "next/link";
import { useState } from "react";
import { BookOpen, Briefcase, ChevronDown, Clock, GraduationCap, IndianRupee, Layers, School } from "lucide-react";
import Breadcrumbs from "@/components/seo/Breadcrumbs.jsx";
import { useApplyAction } from "@/features/auth";
import { useT } from "@/context/PreferencesContext.jsx";
import UniversityFinder from "@/features/catalog/components/UniversityFinder.jsx";
import RelatedBlogs from "@/features/catalog/components/RelatedBlogs.jsx";
import CouponStrip from "@/features/catalog/components/CouponStrip.jsx";
import { SpecializationCard } from "@/features/catalog/components/Cards.jsx";
import { orderPage } from "@/features/catalog/components/sections/SectionRenderer.jsx";
import { shortCourse, shortInr } from "@/features/catalog/format.js";
import { cleanHtml } from "@/lib/cleanHtml.js";

const Wrap = ({ id, title, children }) => (
  <section id={id} aria-labelledby={`${id}-title`} className="mx-auto my-8 w-full max-w-[1400px] scroll-mt-28 px-5 lg:w-[90%]">
    <h2 id={`${id}-title`} className="mb-4 text-xl font-bold text-slate-900 sm:text-2xl">{title}</h2>
    {children}
  </section>
);

function Faqs({ faqs }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
      {faqs.map((f, i) => (
        <div key={i}>
          <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-slate-900">
            {f.question} <ChevronDown size={18} className={`shrink-0 transition ${open === i ? "rotate-180" : ""}`} />
          </button>
          {open === i && <p className="px-4 pb-4 text-sm text-slate-600">{f.answer}</p>}
        </div>
      ))}
    </div>
  );
}

export default function SpecializationDetail({ data }) {
  const t = useT();
  const { specialization: s, course, domain, universities, universitiesConfirmed, otherSpecializations, coupons, blogs } = data;
  const name = `${shortCourse(course.name)} in ${s.name}`;
  const apply = useApplyAction({ defaults: { course: course.name } });
  const fees = universities.map((u) => u.fees?.amount).filter((n) => n != null);
  const minFee = fees.length ? Math.min(...fees) : null;

  const builtIns = {
    overview: s.description ? (
      <Wrap id="overview" title={t("About {name}", { name })}>
        <div className="cv-prose max-w-4xl text-slate-700" dangerouslySetInnerHTML={{ __html: cleanHtml(s.description) }} />
      </Wrap>
    ) : null,
    careers: s.careerRoles?.length ? (
      <Wrap id="careers" title={t("Career options & salary")}>
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-700"><tr><th scope="col" className="px-4 py-2.5">{t("Job role")}</th><th scope="col" className="px-4 py-2.5">{t("Average salary")}</th></tr></thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {s.careerRoles.map((r, i) => <tr key={i}><td className="px-4 py-2.5 font-medium text-slate-800">{r.role}</td><td className="px-4 py-2.5 text-slate-600">{r.salary || "—"}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Wrap>
    ) : null,
    skills: s.skills?.length ? (
      <Wrap id="skills" title={t("Skills you will learn")}>
        <ul className="flex flex-wrap gap-2">{s.skills.map((k) => <li key={k} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">{k}</li>)}</ul>
      </Wrap>
    ) : null,
    universities: (
      <UniversityFinder
        course={course.slug}
        specialization={universitiesConfirmed ? s.slug : undefined}
        title={t("Universities offering {name}", { name })}
        subtitle={universitiesConfirmed ? "" : t("Universities offering {course} — confirm this specialization with a counsellor", { course: shortCourse(course.name) })}
      />
    ),
    coupons: <CouponStrip coupons={coupons} title={t("Coupons for {course}", { course: shortCourse(course.name) })} />,
    others: otherSpecializations.length ? (
      <Wrap id="other-specializations" title={t("Other {course} specializations", { course: shortCourse(course.name) })}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{otherSpecializations.map((o) => <li key={o.slug}><SpecializationCard s={o} /></li>)}</ul>
      </Wrap>
    ) : null,
    blogs: <RelatedBlogs blogs={blogs} />,
    faqs: s.faqs?.length ? <Wrap id="faqs" title={t("Frequently asked questions")}><Faqs faqs={s.faqs} /></Wrap> : null,
  };

  return (
    <main className="bg-slate-50/50 pb-16">
      <div className="mx-auto w-full max-w-[1400px] px-5 pt-4 lg:w-[90%]">
        <Breadcrumbs items={[{ name: t("Courses"), path: "/course" }, { name: course.name, path: `/course/${course.slug}` }, { name: s.name }]} />
      </div>

      <header className="mx-auto mt-3 w-full max-w-[1400px] px-5 lg:w-[90%]">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {domain && <Link href={`/explore/${domain.slug}`} className="inline-flex items-center gap-1 rounded-full bg-[var(--cv-primary)]/10 px-2.5 py-1 text-[var(--cv-primary)] hover:underline"><Layers size={12} /> {domain.name}</Link>}
            {course.level && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{course.level}</span>}
            <Link href={`/course/${course.slug}`} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-slate-600 hover:underline"><GraduationCap size={12} /> {course.name}</Link>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-4xl">{name}</h1>
          {s.shortDescription && <p className="mt-2 max-w-3xl text-sm text-slate-600 sm:text-base">{s.shortDescription}</p>}
          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: School, label: t("Universities"), value: universities.length || "—" },
              { icon: IndianRupee, label: t("Fees from"), value: minFee != null ? shortInr(minFee) : "—" },
              { icon: Clock, label: t("Duration"), value: s.duration || course.duration || "—" },
              { icon: Briefcase, label: t("Career roles"), value: s.careerRoles?.length || "—" },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-2xl bg-slate-50 p-3">
                <dt className="flex items-center gap-1 text-xs text-slate-500"><Icon size={13} /> {label}</dt>
                <dd className="mt-0.5 text-lg font-bold text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={apply} className="rounded-xl bg-[var(--cv-primary)] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90">{t("Apply now")}</button>
            <a href="#universities" className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:border-[var(--cv-primary)]">
              <BookOpen size={16} /> {t("Compare universities")}
            </a>
          </div>
          {s.eligibility && <p className="mt-4 text-sm text-slate-600"><span className="font-semibold text-slate-800">{t("Eligibility")}:</span> {s.eligibility}</p>}
        </div>
      </header>

      {orderPage({ builtIns, sections: s.sections || [], layout: s.layout || [] })}
    </main>
  );
}

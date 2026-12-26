"use client";
// Course page header: everything a student wants at a glance, built from the
// connected catalog (universities, fees, approvals, specializations) — no manual entry.
import Link from "next/link";
import { BadgeCheck, BookOpen, Calculator, Clock, GraduationCap, IndianRupee, Layers, School, Scale } from "lucide-react";
import Breadcrumbs from "@/components/seo/Breadcrumbs.jsx";
import { useApplyAction } from "@/features/auth";
import { useT } from "@/context/PreferencesContext.jsx";
import { Logo } from "./Cards.jsx";
import { shortInr } from "../format.js";

const plain = (html) => String(html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const clip = (s, n) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, "")}…` : s);

export default function CourseHero({ course, graph }) {
  const t = useT();
  const apply = useApplyAction({ defaults: { course: course?.name } });
  const unis = graph?.universities || [];
  const specs = graph?.specializations || [];
  const domain = graph?.domain;

  const lows = unis.map((u) => u.fees?.amount).filter((n) => n != null && n > 0);
  const highs = unis.map((u) => u.fees?.amountMax ?? u.fees?.amount).filter((n) => n != null && n > 0);
  const fee = lows.length ? (Math.min(...lows) === Math.max(...highs) ? shortInr(Math.min(...lows)) : `${shortInr(Math.min(...lows))} – ${shortInr(Math.max(...highs))}`) : "";

  const approvalCount = new Map();
  unis.forEach((u) => (u.approvals || []).forEach((a) => approvalCount.set(a, (approvalCount.get(a) || 0) + 1)));
  const approvals = [...approvalCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a]) => a);
  const top = [...unis].sort((a, b) => (b.isTopRated - a.isTopRated) || (b.rating || 0) - (a.rating || 0)).slice(0, 6);

  const intro = clip(plain(course?.metaDescription || course?.overview?.[0]?.description), 260);
  const duration = graph?.course?.duration || course?.duration || "";
  const level = graph?.course?.level || course?.category || "";

  const stats = [
    { icon: School, label: t("Universities"), value: unis.length || "—" },
    { icon: IndianRupee, label: t("Total fees"), value: fee || "—" },
    { icon: Clock, label: t("Duration"), value: duration || "—" },
    { icon: BookOpen, label: t("Specializations"), value: specs.length || course?.specializations?.length || "—" },
  ];

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 pt-3 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { name: t("Courses"), path: "/course" },
          ...(domain ? [{ name: domain.name, path: `/explore/${domain.slug}` }] : []),
          { name: course?.name, path: `/course/${course?.slug}` },
        ]}
      />
      <header className="mt-3 rounded-3xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {domain && (
                <Link href={`/explore/${domain.slug}`} className="inline-flex items-center gap-1 rounded-full bg-[var(--cv-primary)]/10 px-2.5 py-1 text-[var(--cv-primary)] hover:underline">
                  <Layers size={12} aria-hidden="true" /> {domain.name}
                </Link>
              )}
              {level && <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-slate-600"><GraduationCap size={12} aria-hidden="true" /> {level}</span>}
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">{t("Online")}</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold leading-tight text-[var(--cv-primary)] sm:text-3xl md:text-4xl">{course?.name}</h1>
            {intro && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">{intro}</p>}
            {approvals.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={t("Approvals")}>
                {approvals.map((a) => (
                  <li key={a} className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700"><BadgeCheck size={13} aria-hidden="true" /> {a}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col">
            <button type="button" onClick={apply} className="rounded-xl bg-[var(--cv-primary)] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:opacity-90">{t("Apply now")}</button>
            {unis.length > 1 && (
              <a href="#universities" className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:border-[var(--cv-primary)] hover:text-[var(--cv-primary)]">
                <Scale size={16} aria-hidden="true" /> {t("Compare universities")}
              </a>
            )}
            <Link href={`/emi-calculator?course=${course?.slug}`} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:border-[var(--cv-primary)] hover:text-[var(--cv-primary)]">
              <Calculator size={16} aria-hidden="true" /> {t("EMI calculator")}
            </Link>
            {specs.length > 0 && (
              <a href="#specializations" className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:border-[var(--cv-primary)] hover:text-[var(--cv-primary)]">
                <BookOpen size={16} aria-hidden="true" /> {t("Specializations")}
              </a>
            )}
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-2xl border border-slate-100 bg-white p-3">
              <dt className="flex items-center gap-1 text-xs text-slate-500"><Icon size={13} aria-hidden="true" /> {label}</dt>
              <dd className="mt-0.5 text-base font-bold text-slate-900 sm:text-lg">{value}</dd>
            </div>
          ))}
        </dl>

        {top.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("Top universities for this course")}</p>
            <ul className="flex flex-wrap gap-2">
              {top.map((u) => (
                <li key={u.slug}>
                  <Link href={`/university/${u.slug}`} title={u.name} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 text-xs font-semibold text-slate-700 transition hover:border-[var(--cv-primary)] hover:text-[var(--cv-primary)]">
                    <Logo src={u.image} alt="" size={30} />
                    <span className="max-w-[160px] truncate">{u.name}</span>
                    {u.fees?.amount > 0 && <span className="font-normal text-slate-500">{shortInr(u.fees.amount)}</span>}
                  </Link>
                </li>
              ))}
              {unis.length > top.length && (
                <li><a href="#universities" className="flex h-full items-center rounded-xl px-3 text-xs font-semibold text-[var(--cv-primary)] hover:underline">+{unis.length - top.length} {t("more")}</a></li>
              )}
            </ul>
          </div>
        )}
      </header>
    </div>
  );
}

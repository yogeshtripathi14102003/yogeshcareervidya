"use client";
// Cards shared by search, course, university, domain and specialization pages.
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { BadgeCheck, BookOpen, Building2, Calculator, Check, GraduationCap, Plus, Star } from "lucide-react";
import { assetUrl } from "@/lib/api/assets.js";
import { useT } from "@/context/PreferencesContext.jsx";
import { useCompare, MAX_COMPARE } from "../compareStore.js";
import { feeLabel, shortCourse, shortInr } from "../format.js";

const Logo = ({ src, alt, icon: Icon = Building2, size = 56 }) => {
  const url = assetUrl(src);
  return (
    <div className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-white" style={{ width: size, height: size }}>
      {url ? <Image src={url} alt={alt} width={size} height={size} className="h-full w-full object-contain p-1" unoptimized={url.startsWith("/uploads/")} /> : <Icon size={size / 2.4} className="text-slate-300" aria-hidden="true" />}
    </div>
  );
};

export function CompareButton({ university, className = "" }) {
  const t = useT();
  const { has, toggle } = useCompare();
  const on = has(university._id);
  const click = (e) => {
    e.preventDefault();
    const r = toggle({ _id: university._id, name: university.name, slug: university.slug, image: university.image });
    if (r === "full") toast.error(t("You can compare up to {n} universities", { n: MAX_COMPARE }));
  };
  return (
    <button
      type="button"
      onClick={click}
      aria-pressed={on}
      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${on ? "border-[var(--cv-primary)] bg-[var(--cv-primary)] text-white" : "border-slate-300 bg-white text-slate-700 hover:border-[var(--cv-primary)] hover:text-[var(--cv-primary)]"} ${className}`}
    >
      {on ? <Check size={14} /> : <Plus size={14} />} {on ? t("Added to compare") : t("Compare")}
    </button>
  );
}

/** u: { _id, name, slug, image, approvals[], rating, fees?, duration?, mode?, offering?, courseCount?, badgeText? } */
export function UniversityCard({ u, courseSlug, showCompare = true }) {
  const t = useT();
  const off = u.offering || (u.fees ? u : null);
  const approvals = (u.approvals || []).map((a) => (typeof a === "string" ? a : a.name)).filter(Boolean);
  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
      <div className="flex items-start gap-3">
        <Logo src={u.image} alt={u.name} />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-sm font-bold text-slate-900 sm:text-base">
            <Link href={`/university/${u.slug}`} className="hover:text-[var(--cv-primary)]">{u.name}</Link>
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            {u.rating > 0 && <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600"><Star size={12} fill="currentColor" /> {u.rating.toFixed(1)}</span>}
            {u.location?.state && <span>{u.location.city ? `${u.location.city}, ` : ""}{u.location.state}</span>}
            {u.courseCount > 0 && <span>{u.courseCount} {t("courses")}</span>}
          </div>
        </div>
        {(off?.badgeText || off?.isTopRated) && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">{off.badgeText || t("Top rated")}</span>}
      </div>
      {approvals.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1" aria-label={t("Approvals")}>
          {approvals.slice(0, 4).map((a) => (
            <li key={a} className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700"><BadgeCheck size={12} /> {a}</li>
          ))}
        </ul>
      )}
      {off && (off.fees || off.duration) && (
        <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
          {feeLabel(off.fees) && <div><dt className="text-slate-500">{t("Total fees")}</dt><dd className="font-bold text-slate-900">{feeLabel(off.fees)}</dd></div>}
          {off.duration && <div><dt className="text-slate-500">{t("Duration")}</dt><dd className="font-bold text-slate-900">{off.duration}</dd></div>}
        </dl>
      )}
      {courseSlug && off?.fees?.amount > 0 && (
        <Link href={`/emi-calculator?course=${courseSlug}&university=${u.slug}`} className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[var(--cv-primary)]">
          <Calculator size={12} aria-hidden="true" /> {t("Calculate EMI")}
        </Link>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <Link href={`/university/${u.slug}${courseSlug ? `#courses` : ""}`} className="text-xs font-semibold text-[var(--cv-primary)] hover:underline">{t("View details")} →</Link>
        {showCompare && <CompareButton university={u} />}
      </div>
    </article>
  );
}

/** c: { name, slug, level, duration, logo, universities, minFee, specializations, domain } */
export function CourseCard({ c }) {
  const t = useT();
  return (
    <Link href={`/course/${c.slug}`} className="group flex h-full items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-[var(--cv-primary)] hover:shadow-md">
      <Logo src={c.logo} alt={c.name} icon={GraduationCap} size={48} />
      <div className="min-w-0">
        <h3 className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-[var(--cv-primary)]">{c.name}</h3>
        <p className="mt-0.5 text-xs text-slate-500">{[c.level, c.duration].filter(Boolean).join(" · ")}</p>
        <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-slate-600">
          {c.universities > 0 && <span>{c.universities} {t("universities")}</span>}
          {c.specializations > 0 && <span>{c.specializations} {t("specializations")}</span>}
          {c.minFee != null && <span className="font-semibold text-slate-800">{t("from")} {shortInr(c.minFee)}</span>}
        </p>
      </div>
    </Link>
  );
}

/** s: { name, url, shortDescription, universities, minFee, course? } */
export function SpecializationCard({ s, courseName }) {
  const t = useT();
  return (
    <Link href={s.url} className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-3 transition hover:border-[var(--cv-primary)] hover:shadow-sm">
      <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 group-hover:text-[var(--cv-primary)]">
        <BookOpen size={15} className="shrink-0 text-[var(--cv-primary)]" aria-hidden="true" />
        <span className="line-clamp-2">{courseName ? `${shortCourse(courseName)} in ${s.name}` : s.name}</span>
      </span>
      {s.shortDescription && <span className="mt-1 line-clamp-2 text-xs text-slate-500">{s.shortDescription}</span>}
      {(s.universities > 0 || s.minFee != null) && (
        <span className="mt-auto pt-1.5 text-[11px] text-slate-500">
          {s.universities > 0 && `${s.universities} ${t("universities")}`}
          {s.minFee != null && ` · ${t("from")} ${shortInr(s.minFee)}`}
        </span>
      )}
    </Link>
  );
}

export { Logo };

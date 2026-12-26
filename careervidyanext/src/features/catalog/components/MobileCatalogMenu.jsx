"use client";
// Phone version of the header mega menus, shown inside the mobile sidebar as drill-down screens:
//   Explore Programs → domain → course → specializations → specialization page
//   Top Universities → course → specializations → that specialization's universities
//                      (or the course's universities when it has no specializations)
// Same data as the desktop menus (HeaderMenus.jsx): /catalog/domains, /catalog/specializations.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, ChevronLeft, ChevronRight, GraduationCap, Search, Sparkles, X } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { useT } from "@/context/PreferencesContext.jsx";
import { catalogService } from "@/services";
import { Logo, compareLabel, useDomains } from "./HeaderMenus.jsx";

const STALE = 5 * 60 * 1000;

/** Logo, or a soft icon tile when the item has no image. */
function Thumb({ src, icon: Icon = GraduationCap, size = 40 }) {
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-white" style={{ width: size, height: size }}>
      {src ? <Logo src={src} size={size - 6} /> : <Icon size={size / 2.2} className="text-[var(--cv-primary)]/60" aria-hidden="true" />}
    </span>
  );
}

function Row({ onClick, href, onNavigate, thumb, title, sub, badge }) {
  const inner = (
    <>
      {thumb}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="line-clamp-2 text-[14px] font-semibold leading-snug text-slate-900">{title}</span>
          {badge}
        </span>
        {sub && <span className="mt-0.5 block text-[11.5px] text-slate-500">{sub}</span>}
      </span>
      <ChevronRight size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
    </>
  );
  const cls = "flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition active:scale-[0.99] hover:border-[var(--cv-primary)]";
  return (
    <li>
      {href ? <Link href={href} onClick={onNavigate} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>}
    </li>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <label className="mb-3 flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 focus-within:border-[var(--cv-primary)] focus-within:bg-white">
      <Search size={15} className="text-slate-400" aria-hidden="true" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
    </label>
  );
}

const Skeleton = ({ rows = 6, h = "h-14" }) => (
  <ul className="space-y-2">{Array.from({ length: rows }, (_, i) => <li key={i} className={`${h} animate-pulse rounded-xl bg-slate-100`} />)}</ul>
);

function FooterLink({ href, onNavigate, children }) {
  return (
    <Link href={href} onClick={onNavigate} className="mt-3 flex items-center justify-center gap-1 rounded-xl bg-[var(--cv-primary-light,#eef4ff)] px-3 py-2.5 text-sm font-semibold text-[var(--cv-primary)]">
      {children} <ArrowRight size={14} aria-hidden="true" />
    </Link>
  );
}

/** Specializations of a course as 2-column cards. `toUniversities` = link to the spec's university list. */
function SpecGrid({ course, toUniversities, onNavigate }) {
  const t = useT();
  const specs = useApiQuery(["catalog", "specializations", course.slug], () => catalogService.specializations({ course: course.slug, limit: 100 }), { staleTime: STALE });
  const rows = useMemo(() => [...(specs.data?.data || [])].sort((a, b) => (b.universities || 0) - (a.universities || 0) || a.name.localeCompare(b.name)), [specs.data]);
  const unis = useApiQuery(["catalog", "menu-universities", course.slug], () => catalogService.universities({ course: course.slug, limit: 12 }), {
    enabled: specs.isSuccess && !rows.length,
    staleTime: STALE,
  });

  if (specs.isError) return <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{t("Could not load right now. Please refresh the page.")}</p>;
  if (specs.isPending) return <ul className="grid grid-cols-2 gap-2.5">{Array.from({ length: 6 }, (_, i) => <li key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}</ul>;
  if (rows.length)
    return (
      <ul className="grid grid-cols-2 gap-2.5">
        {rows.map((s) => (
          <li key={s._id}>
            <Link
              href={toUniversities && s.universities > 0 ? `${s.url}#universities` : s.url}
              onClick={onNavigate}
              className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-3 transition active:scale-[0.99] hover:border-[var(--cv-primary)]"
            >
              <Thumb src={s.image || course.logo} icon={Sparkles} size={36} />
              <span className="mt-2 line-clamp-2 text-[13px] font-semibold leading-snug text-slate-900">{s.name}</span>
              <span className="mt-auto flex items-center gap-1 pt-1.5 text-[11px] font-medium text-slate-600">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--cv-accent,#f97316)]" />
                {s.universities > 0 ? compareLabel(t, s.universities) : t("View details")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    );
  // No specializations: the universities that offer the course.
  if (unis.isPending) return <Skeleton rows={5} />;
  const list = unis.data?.data || [];
  if (!list.length) return <p className="py-6 text-center text-sm text-slate-500">{t("No universities listed for this course yet.")}</p>;
  return (
    <ul className="space-y-2">
      {list.map((u) => (
        <Row key={u._id} href={`/university/${u.slug}`} onNavigate={onNavigate} thumb={<Thumb src={u.image} icon={Building2} />} title={u.name?.trim()} sub={u.offering?.fees?.amount ? `₹${Number(u.offering.fees.amount).toLocaleString("en-IN")}` : ""} />
      ))}
    </ul>
  );
}

const courseSub = (t, c) =>
  [c.specializations > 0 && t("{n}+ Specializations", { n: c.specializations }), c.universities > 0 && compareLabel(t, c.universities)].filter(Boolean).join(" · ");

/** mode: "programs" | "universities". onBack → main menu; onNavigate → close the sidebar. */
export default function MobileCatalogMenu({ mode, onBack, onNavigate, onClose }) {
  const t = useT();
  const domains = useDomains(true);
  const [domainSlug, setDomain] = useState("");
  const [courseSlug, setCourse] = useState("");
  const [q, setQ] = useState("");
  const [dir, setDir] = useState("fwd"); // which way the next level slides in
  const rootRef = useRef(null);
  // Each new level starts at the top of the sidebar.
  useEffect(() => {
    const body = rootRef.current?.closest(".sidebar-body");
    if (body) body.scrollTop = 0;
  }, [domainSlug, courseSlug]);

  const all = useMemo(() => (domains.data || []).flatMap((d) => d.courses.map((c) => ({ ...c, domainName: d.name, domainSlug: d.slug }))), [domains.data]);
  const domain = (domains.data || []).find((d) => d.slug === domainSlug);
  const course = all.find((c) => c.slug === courseSlug);
  const needle = q.trim().toLowerCase();
  const found = needle ? all.filter((c) => c.name.toLowerCase().includes(needle) || c.domainName.toLowerCase().includes(needle)) : [];

  const back = () => {
    setDir("back");
    if (course) setCourse("");
    else if (domain) setDomain("");
    else onBack();
  };
  const openCourse = (c) => {
    setDir("fwd");
    setCourse(c.slug);
    setQ("");
  };

  const rootTitle = mode === "programs" ? t("Explore Programs") : t("Top Universities");
  const title = course?.name || domain?.name || rootTitle;
  const crumb = course ? (mode === "programs" ? course.domainName : rootTitle) : domain ? rootTitle : "";

  let body;
  if (domains.isError) body = <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{t("Could not load right now. Please refresh the page.")}</p>;
  else if (domains.isPending) body = <Skeleton rows={7} />;
  else if (course) {
    body = (
      <>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          {mode === "programs" ? t("Choose a specialization") : t("Pick a specialization to see its universities")}
        </p>
        <SpecGrid course={course} toUniversities={mode === "universities"} onNavigate={onNavigate} />
        {mode === "programs" ? (
          <FooterLink href={`/course/${course.slug}`} onNavigate={onNavigate}>{t("View {name} details", { name: course.name })}</FooterLink>
        ) : (
          <FooterLink href={`/course/${course.slug}#universities`} onNavigate={onNavigate}>{t("All {name} universities", { name: course.name })}</FooterLink>
        )}
      </>
    );
  } else if (needle) {
    body = found.length ? (
      <ul className="space-y-2">
        {found.map((c) => <Row key={c.slug} onClick={() => openCourse(c)} thumb={<Thumb src={c.logo} />} title={c.name} sub={`${c.domainName} · ${courseSub(t, c) || t("View details")}`} />)}
      </ul>
    ) : (
      <p className="py-6 text-center text-sm text-slate-500">{t("No course matches your search.")}</p>
    );
  } else if (mode === "programs" && !domain) {
    body = (
      <>
        <ul className="space-y-2">
          {(domains.data || []).map((d) => (
            <Row key={d.slug} onClick={() => { setDir("fwd"); setDomain(d.slug); }} thumb={<Thumb icon={GraduationCap} />} title={d.name} sub={d.courses.length === 1 ? t("1 course") : t("{n} courses", { n: d.courses.length })} />
          ))}
        </ul>
        <FooterLink href="/explore" onNavigate={onNavigate}>{t("View All Courses")}</FooterLink>
      </>
    );
  } else {
    const list = mode === "programs" ? domain.courses : all;
    body = (
      <>
        <ul className="space-y-2">
          {list.map((c) => (
            <Row
              key={c.slug}
              onClick={() => openCourse(c)}
              thumb={<Thumb src={c.logo} />}
              title={c.name}
              sub={mode === "programs" ? courseSub(t, c) || t("View details") : c.universities > 0 ? compareLabel(t, c.universities) : t("View details")}
            />
          ))}
        </ul>
        {mode === "programs" ? (
          <FooterLink href={`/explore/${domain.slug}`} onNavigate={onNavigate}>{t("View all {name} courses", { name: domain.name })}</FooterLink>
        ) : (
          <FooterLink href="/top-universities" onNavigate={onNavigate}>{t("View All Universities")}</FooterLink>
        )}
      </>
    );
  }

  return (
    <div ref={rootRef} className="flex min-h-full flex-col">
      <div className="sticky -top-4 z-10 -mx-4 -mt-4 mb-3 flex items-center gap-2 border-b border-slate-100 bg-white px-3 py-2.5">
        <button type="button" onClick={back} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-[var(--cv-primary-light,#eef4ff)]" aria-label={t("Back")}>
          <ChevronLeft size={18} />
        </button>
        <div key={`t-${domainSlug}-${courseSlug}`} className={`min-w-0 flex-1 ${dir === "back" ? "cv-slide-back" : "cv-slide-fwd"}`}>
          {crumb && <p className="truncate text-[11px] font-medium text-slate-500">{crumb}</p>}
          <p className="truncate text-[15px] font-bold text-slate-900">{title}</p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200" aria-label={t("Close menu")}>
            <X size={18} />
          </button>
        )}
      </div>
      <div key={`b-${domainSlug}-${courseSlug}`} className={dir === "back" ? "cv-slide-back" : "cv-slide-fwd"}>
        {!course && (mode === "universities" || !domain) && <SearchInput value={q} onChange={setQ} placeholder={t("Search a course…")} />}
        {body}
      </div>
    </div>
  );
}

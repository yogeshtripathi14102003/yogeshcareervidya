"use client";
// Header mega menus built from the live catalog:
//   EXPLORE PROGRAMS  → domains on the left, that domain's courses on the right
//                       (specialization count, universities to compare, links).
//   TOP UNIVERSITIES  → courses on the left, that course's specializations on the right
//                       (universities offering each); falls back to the course's universities.
// Data: /catalog/domains (one cached call, loaded the first time a menu opens).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowRight, Building2, ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { useApiQuery, useDebounce } from "@/hooks";
import { useT } from "@/context/PreferencesContext.jsx";
import { assetUrl } from "@/lib/api/assets.js";
import { catalogService } from "@/services";

/** Open on hover (with a short close delay so the pointer can travel into the panel), on focus, and on click; closes on Esc, on leaving, and after navigating. */
function useMenu() {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  const show = useCallback(() => {
    clearTimeout(timer.current);
    setOpen(true);
  }, []);
  const hide = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 160);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const wrapProps = {
    onMouseEnter: show,
    onMouseLeave: hide,
    onFocus: show,
    onBlur: (e) => !e.currentTarget.contains(e.relatedTarget) && hide(),
    onKeyDown: (e) => e.key === "Escape" && setOpen(false),
  };
  return { open, setOpen, wrapProps };
}

export function useDomains(enabled) {
  return useApiQuery(["catalog", "domains"], () => catalogService.domains(), { enabled, staleTime: 5 * 60 * 1000 });
}

/** The item's own image (course logo, specialization image, university logo); nothing when there is none. */
export function Logo({ src, size = 40, className = "" }) {
  const url = assetUrl(src);
  if (!url) return null;
  return (
    <span className={`relative block shrink-0 ${className}`} style={{ width: size, height: size }}>
      <Image src={url} alt="" fill sizes={`${size}px`} className="object-contain transition-transform duration-300 group-hover:scale-105" unoptimized={url.startsWith("/uploads/")} />
    </span>
  );
}

// Tag colours, same palette as the Explore page.
const TAG_STYLE = [
  [/trend/i, { bg: "#FFF7ED", color: "var(--cv-accent-dark)" }],
  [/roi/i, { bg: "#ECFDF5", color: "#047857" }],
  [/global|international/i, { bg: "#EFF6FF", color: "var(--cv-primary)" }],
  [/new/i, { bg: "#FDF2F8", color: "#BE185D" }],
];
export const tagStyle = (tag) => TAG_STYLE.find(([rx]) => rx.test(tag))?.[1] || { bg: "var(--cv-primary-light)", color: "var(--cv-primary)" };

function Trigger({ label, open, setOpen, href }) {
  return (
    <Link
      href={href}
      aria-expanded={open}
      aria-haspopup="true"
      onClick={(e) => {
        // First tap on touch screens opens the menu instead of leaving the page.
        if (!open) {
          e.preventDefault();
          setOpen(true);
        }
      }}
      className="flex items-center gap-1"
    >
      {label} <ChevronDown size={13} className={`chevron-icon ${open ? "rotate-180" : ""}`} />
    </Link>
  );
}

export const compareLabel = (t, n) => (n === 1 ? t("Compare 1 University") : t("Compare {n} Universities", { n }));

const Skeleton = ({ rows = 6, className = "h-28" }) => (
  <ul className="grid grid-cols-2 gap-3 xl:grid-cols-3">{Array.from({ length: rows }, (_, i) => <li key={i} className={`${className} animate-pulse rounded-2xl bg-slate-100`} />)}</ul>
);

const LoadError = () => {
  const t = useT();
  return <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{t("Could not load right now. Please refresh the page.")}</p>;
};

// ------------------------------------------------------------------ EXPLORE PROGRAMS
// Compact, equal cards: logo + name, one stats line. No badges, so no card stands out.
function CourseCard({ c, close }) {
  const t = useT();
  const specs = c.specializations > 0 ? t("{n}+ Specializations", { n: c.specializations }) : null;
  const unis = `${c.universities || 0} ${c.universities === 1 ? t("University") : t("Universities")}`;
  return (
    <li>
      <Link
        href={`/course/${c.slug}`}
        onClick={close}
        className="group flex h-full items-center gap-3 rounded-xl border border-[var(--cv-neutral-border)] bg-white px-3 py-2.5 transition-colors hover:border-[var(--cv-primary)] hover:bg-[var(--cv-primary-light)]"
      >
        <Logo src={c.logo} size={34} className="shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[13px] font-semibold leading-snug" style={{ color: "var(--cv-neutral-dark)" }}>{c.name}</span>
          <span className="mt-0.5 block text-[11px] leading-snug" style={{ color: "var(--cv-neutral-mid)" }}>
            {specs ? `${specs} · ${unis}` : unis}
          </span>
        </span>
        <ChevronRight size={14} className="shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--cv-primary)]" aria-hidden="true" />
      </Link>
    </li>
  );
}

export function ProgramsMenu() {
  const t = useT();
  const { open, setOpen, wrapProps } = useMenu();
  const domains = useDomains(open);
  const list = useMemo(() => (domains.data || []).filter((d) => d.courses?.length), [domains.data]);
  const [activeSlug, setActive] = useState("");
  const active = list.find((d) => d.slug === activeSlug) || list[0];
  const [q, setQ] = useState("");
  const dq = useDebounce(q.trim(), 200);
  const close = () => setOpen(false);

  // Search: courses from every domain (instant) + specializations (server).
  const courseHits = useMemo(() => {
    if (!dq) return [];
    const needle = dq.toLowerCase();
    return list.flatMap((d) => d.courses).filter((c) => c.name.toLowerCase().includes(needle)).slice(0, 9);
  }, [dq, list]);
  const specHits = useApiQuery(["catalog", "suggest", dq, ""], () => catalogService.suggest(dq), { enabled: open && dq.length >= 2, staleTime: 60 * 1000 });
  const specs = (specHits.data?.results || []).filter((r) => r.type === "specialization").slice(0, 8);

  return (
    <div className={`mega-menu-wrap mega-menu-wrap--wide ${open ? "is-open" : ""}`} {...wrapProps}>
      <Trigger label={t("EXPLORE PROGRAMS")} href="/explore" open={open} setOpen={setOpen} />
      <div className="mega-panel mega-panel--wide" role="region" aria-label={t("Explore programs")}>
        {open && (
          <div className="grid grid-cols-[230px_1fr] gap-4 p-4 text-left xl:grid-cols-[250px_1fr] xl:gap-5 xl:p-5">
            <div>
              <p className="mb-2 px-2 text-base font-bold text-[var(--cv-primary)]">{t("Browse by domain")}</p>
              {domains.isPending ? (
                <ul className="space-y-2">{Array.from({ length: 7 }, (_, i) => <li key={i} className="h-11 animate-pulse rounded-xl bg-slate-100" />)}</ul>
              ) : (
                <ul className="max-h-[60vh] space-y-0.5 overflow-y-auto pr-1">
                  {list.map((d) => {
                    const on = d.slug === active?.slug && !dq;
                    return (
                      <li key={d.slug}>
                        <button
                          type="button"
                          onMouseEnter={() => (setActive(d.slug), setQ(""))}
                          onFocus={() => setActive(d.slug)}
                          onClick={() => (setActive(d.slug), setQ(""))}
                          aria-pressed={on}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${on ? "bg-[var(--cv-primary-light)] text-[var(--cv-primary)]" : "text-slate-800 hover:bg-slate-50"}`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">{d.name}</span>
                            <span className={`text-[11px] "text-slate-500"`}>{d.shortName || t("{n} courses", { n: d.courseCount })}</span>
                          </span>
                          <ChevronRight size={15} className="shrink-0 opacity-60" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="min-w-0">
              <label className="mb-3 flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 focus-within:border-[var(--cv-primary)]">
                <Search size={16} className="text-slate-400" aria-hidden="true" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search courses and specializations…")} aria-label={t("Search courses and specializations…")} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
                {q && <button type="button" onClick={() => setQ("")} aria-label={t("Clear")} className="text-slate-400"><X size={14} /></button>}
              </label>

              <div className="max-h-[56vh] overflow-y-auto pr-1">
                {domains.isError ? (
                  <LoadError />
                ) : domains.isPending ? (
                  <Skeleton />
                ) : dq ? (
                  <>
                    {courseHits.length > 0 && <ul className="grid grid-cols-2 gap-2.5 xl:grid-cols-3">{courseHits.map((c) => <CourseCard key={c._id} c={c} close={close} />)}</ul>}
                    {specs.length > 0 && (
                      <>
                        <p className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-slate-400">{t("Specializations")}</p>
                        <ul className="grid grid-cols-2 gap-2 xl:grid-cols-3">
                          {specs.map((s) => (
                            <li key={s.id}>
                              <Link href={s.url} onClick={close} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm hover:border-[var(--cv-primary)]">
                                <Logo src={s.image} size={28} />
                                <span className="min-w-0"><span className="block truncate font-semibold text-slate-900">{s.title}</span><span className="block truncate text-xs text-slate-500">{s.subtitle}</span></span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    {!courseHits.length && !specs.length && !specHits.isFetching && (
                      <p className="py-6 text-center text-sm text-slate-500">
                        {t("No match for “{q}”.", { q: dq })}{" "}
                        <Link href={`/search?q=${encodeURIComponent(dq)}`} onClick={close} className="font-semibold text-[var(--cv-primary)] hover:underline">{t("Search the whole site")}</Link>
                      </p>
                    )}
                  </>
                ) : (
                  active && (
                    <>
                      <div className="mb-3 border-b pb-3" style={{ borderColor: "var(--cv-neutral-border)" }}>
                        <h3 className="text-base font-semibold leading-tight" style={{ color: "var(--cv-neutral-dark)" }}>{active.name}</h3>
                        <p className="mt-0.5 text-xs" style={{ color: "var(--cv-neutral-mid)" }}>{t("{n} courses available", { n: active.courses.length })}</p>
                      </div>
                      <ul className="grid grid-cols-2 gap-2.5 xl:grid-cols-3">{active.courses.map((c) => <CourseCard key={c._id} c={c} close={close} />)}</ul>
                    </>
                  )
                )}
              </div>
              <div className="mt-3 flex justify-end border-t border-slate-100 pt-3 text-sm">
                <Link href={active && !dq ? `/explore/${active.slug}` : "/explore"} onClick={close} className="inline-flex items-center gap-1 font-semibold text-[var(--cv-primary)] hover:underline">
                  {active && !dq ? t("All {name} courses", { name: active.name }) : t("View All Courses →")} <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ TOP UNIVERSITIES
function CourseSpecializations({ course, close }) {
  const t = useT();
  const specs = useApiQuery(["catalog", "specializations", course.slug], () => catalogService.specializations({ course: course.slug, limit: 100 }), { staleTime: 5 * 60 * 1000 });
  const unis = useApiQuery(["catalog", "menu-universities", course.slug], () => catalogService.universities({ course: course.slug, limit: 12 }), {
    enabled: specs.isSuccess && !(specs.data?.data || []).length,
    staleTime: 5 * 60 * 1000,
  });
  const rows = [...(specs.data?.data || [])].sort((a, b) => (b.universities || 0) - (a.universities || 0) || a.name.localeCompare(b.name));

  if (specs.isError) return <LoadError />;
  if (specs.isPending) return <Skeleton rows={8} className="h-20" />;
  if (rows.length)
    return (
      <ul className="grid grid-cols-2 gap-3">
        {rows.map((s) => (
          <li key={s._id} className="relative rounded-2xl border border-slate-200 bg-white p-3.5 transition hover:border-[var(--cv-primary)] hover:shadow-md">
            <Logo src={s.image || course.logo} size={36} className="mb-1" />
            <Link href={s.universities > 0 ? `${s.url}#universities` : s.url} onClick={close} className="mt-1.5 line-clamp-2 block text-sm font-semibold text-slate-900 after:absolute after:inset-0 hover:text-[var(--cv-primary)]">{s.name}</Link>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-700">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--cv-primary)]" />
              {s.universities > 0 ? compareLabel(t, s.universities) : t("View details")}
            </p>
          </li>
        ))}
      </ul>
    );
  // No specializations for this course: list the universities that offer it.
  if (unis.isPending) return <Skeleton rows={6} className="h-16" />;
  const list = unis.data?.data || [];
  if (!list.length) return <p className="py-6 text-center text-sm text-slate-500">{t("No universities listed for this course yet.")}</p>;
  return (
    <ul className="grid grid-cols-2 gap-3">
      {list.map((u) => (
        <li key={u._id}>
          <Link href={`/university/${u.slug}`} onClick={close} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 hover:border-[var(--cv-primary)]">
            <Logo src={u.image} size={36} />
            <span className="line-clamp-2 text-sm font-semibold text-slate-900">{u.name?.trim()}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function UniversitiesMenu() {
  const t = useT();
  const { open, setOpen, wrapProps } = useMenu();
  const domains = useDomains(open);
  const courses = useMemo(() => (domains.data || []).flatMap((d) => d.courses.map((c) => ({ ...c, domainName: d.name }))), [domains.data]);
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle ? courses.filter((c) => c.name.toLowerCase().includes(needle) || c.domainName.toLowerCase().includes(needle)) : courses;
  }, [courses, q]);
  const [activeSlug, setActive] = useState("");
  const active = shown.find((c) => c.slug === activeSlug) || shown[0];
  const close = () => setOpen(false);

  return (
    <div className={`mega-menu-wrap mega-menu-wrap--wide ${open ? "is-open" : ""}`} {...wrapProps}>
      <Trigger label={t("TOP UNIVERSITIES")} href="/top-universities" open={open} setOpen={setOpen} />
      <div className="mega-panel mega-panel--wide" role="region" aria-label={t("Top universities")}>
        {open && (
          <div className="grid grid-cols-[300px_1fr] gap-5 p-5 text-left">
            <div className="min-w-0">
              <p className="mb-2 px-1 text-base font-bold text-slate-900">{t("Discover top universities")}</p>
              <label className="mb-2 flex items-center gap-2 rounded-full border border-slate-300 px-3 py-1.5 focus-within:border-[var(--cv-primary)]">
                <Search size={15} className="text-slate-400" aria-hidden="true" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search a course…")} aria-label={t("Search a course…")} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
              </label>
              {domains.isPending ? (
                <ul className="space-y-2">{Array.from({ length: 7 }, (_, i) => <li key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />)}</ul>
              ) : (
                <ul className="max-h-[58vh] overflow-y-auto pr-1">
                  {shown.map((c) => {
                    const on = c.slug === active?.slug;
                    return (
                      <li key={c._id}>
                        <button
                          type="button"
                          onMouseEnter={() => setActive(c.slug)}
                          onFocus={() => setActive(c.slug)}
                          onClick={() => setActive(c.slug)}
                          aria-pressed={on}
                          className={`flex w-full items-center justify-between border-l-4 px-3 py-2.5 text-left transition ${on ? "border-[var(--cv-primary)] bg-[var(--cv-primary)]/10" : "border-transparent hover:bg-slate-50"}`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-slate-800">{c.name}</span>
                            <span className="block truncate text-[11px] text-[var(--cv-primary)]">{c.domainName}</span>
                          </span>
                          <ChevronRight size={15} className="shrink-0 text-slate-400" />
                        </button>
                      </li>
                    );
                  })}
                  {!shown.length && <li className="px-3 py-4 text-sm text-slate-500">{t("No match for “{q}”.", { q: q.trim() })}</li>}
                </ul>
              )}
            </div>

            <div className="min-w-0">
              {domains.isError ? (
                <LoadError />
              ) : !active ? (
                <Skeleton rows={8} className="h-20" />
              ) : (
                <>
                  <nav aria-label={t("Breadcrumb")} className="mb-3 flex flex-wrap items-center gap-1.5 text-sm">
                    <Link href="/top-universities" onClick={close} className="text-slate-500 hover:text-[var(--cv-primary)]">{t("Top Universities")}</Link>
                    <ChevronRight size={14} className="text-slate-400" />
                    <Link href={`/course/${active.slug}`} onClick={close} className="font-semibold text-[var(--cv-primary)] hover:underline">{active.name}</Link>
                    <ChevronRight size={14} className="text-slate-400" />
                    <span className="font-semibold text-[var(--cv-primary)]">{t("Specializations")}</span>
                  </nav>
                  <div className="max-h-[56vh] overflow-y-auto pr-1">
                    <CourseSpecializations key={active.slug} course={active} close={close} />
                  </div>
                  <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
                    <Link href={`/course/${active.slug}#universities`} onClick={close} className="inline-flex items-center gap-1 font-semibold text-[var(--cv-primary)] hover:underline">
                      <Building2 size={14} /> {active.universities > 1 ? t("Compare all {n} universities for {name}", { n: active.universities, name: active.name }) : t("Universities for {name}", { name: active.name })}
                    </Link>
                    <Link href="/top-universities" onClick={close} className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[var(--cv-primary)]">
                      {t("View All Universities →")}
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

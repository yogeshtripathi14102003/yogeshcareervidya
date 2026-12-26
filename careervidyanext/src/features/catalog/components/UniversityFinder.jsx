"use client";
// Universities with backend filters: fee budget, approval, mode, state, name, sort.
// Works for one course (course page), a domain (explore page), a specialization, or all.
// With `syncUrl`, filters live in the address bar so a filtered list can be shared.
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { Filter, RotateCcw, X } from "lucide-react";
import { useApiQuery, useDebounce } from "@/hooks";
import { useT } from "@/context/PreferencesContext.jsx";
import { catalogService } from "@/services";
import { UniversityCard } from "./Cards.jsx";
import CompareTray from "./CompareTray.jsx";
import { shortInr } from "../format.js";

const BUDGETS = [
  { key: "", label: "Any budget" },
  { key: "0-50000", label: "Under ₹50K" },
  { key: "0-100000", label: "Under ₹1 L" },
  { key: "0-200000", label: "Under ₹2 L" },
  { key: "0-300000", label: "Under ₹3 L" },
  { key: "300000-", label: "₹3 L and above" },
];
const SORTS = [
  { key: "popular", label: "Most popular" },
  { key: "fees-asc", label: "Fees: low to high" },
  { key: "fees-desc", label: "Fees: high to low" },
  { key: "rating", label: "Rating" },
  { key: "name", label: "Name (A–Z)" },
];
const KEYS = ["course", "sort", "budget", "approval", "mode", "state", "uq"];
const PAGE = 12;

const Select = ({ label, value, onChange, children }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-800 focus:border-[var(--cv-primary)] focus:outline-none">
      {children}
    </select>
  </label>
);

// pickCourse: adds a "Course" filter (all universities page). pageSize / autoLoad: bigger pages that
// keep loading while scrolling, so every university can be reached without clicking.
function Finder({ course: fixedCourse, domain, specialization, title, subtitle, syncUrl = false, id = "universities", pickCourse = false, pageSize = PAGE, autoLoad = false }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const initial = () => Object.fromEntries(KEYS.map((k) => [k, (syncUrl && params.get(k)) || (k === "sort" ? (fixedCourse ? "fees-asc" : "popular") : "")]));
  const [f, setF] = useState(initial);
  const [showFilters, setShowFilters] = useState(false);
  const uq = useDebounce(f.uq, 350);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  const reset = () => setF({ course: "", sort: fixedCourse ? "fees-asc" : "popular", budget: "", approval: "", mode: "", state: "", uq: "" });
  const course = fixedCourse || (pickCourse ? f.course : "");
  const domains = useApiQuery(["catalog", "domains"], () => catalogService.domains(), { enabled: pickCourse, staleTime: 5 * 60 * 1000 });

  useEffect(() => {
    if (!syncUrl) return;
    const sp = new URLSearchParams(params.toString());
    for (const k of KEYS) (f[k] ? sp.set(k, f[k]) : sp.delete(k));
    const next = sp.toString();
    if (next !== params.toString()) router.replace(`${pathname}${next ? `?${next}` : ""}`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.course, f.sort, f.budget, f.approval, f.mode, f.state, uq, syncUrl]);

  const query = useMemo(() => {
    const [min, max] = (f.budget || "-").split("-");
    return {
      ...(course && { course }), ...(domain && { domain }), ...(specialization && { specialization }),
      sort: f.sort || "popular", ...(min && { feeMin: min }), ...(max && { feeMax: max }),
      ...(f.approval && { approval: f.approval }), ...(f.mode && { mode: f.mode }), ...(f.state && { state: f.state }), ...(uq && { q: uq }),
      limit: pageSize,
    };
  }, [course, domain, specialization, f.sort, f.budget, f.approval, f.mode, f.state, uq, pageSize]);

  const q = useInfiniteQuery({
    queryKey: ["catalog", "universities", query],
    queryFn: ({ pageParam = 1 }) => catalogService.universities({ ...query, page: pageParam }),
    getNextPageParam: (last) => (last?.pagination && last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined),
    initialPageParam: 1,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
  const pages = q.data?.pages || [];
  const rows = pages.flatMap((p) => p?.data || []);
  const facets = pages[0]?.facets || {};
  const total = pages[0]?.pagination?.total ?? 0;
  const active = KEYS.filter((k) => k !== "sort" && f[k] && (k !== "course" || pickCourse)).length;

  // Keep loading as the end of the list scrolls into view.
  const sentinel = useRef(null);
  useEffect(() => {
    if (!autoLoad || !sentinel.current || !q.hasNextPage) return;
    const io = new IntersectionObserver((entries) => entries[0].isIntersecting && !q.isFetchingNextPage && q.fetchNextPage(), { rootMargin: "600px" });
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, [autoLoad, q, rows.length]);

  const filters = (
    <div className="space-y-3">
      {pickCourse && (
        <Select label={t("Course")} value={f.course} onChange={(v) => set("course", v)}>
          <option value="">{t("All courses")}</option>
          {(domains.data || []).filter((d) => d.courses?.length).map((d) => (
            <optgroup key={d.slug} label={d.name}>
              {d.courses.map((c) => <option key={c.slug} value={c.slug}>{c.name}{c.universities ? ` (${c.universities})` : ""}</option>)}
            </optgroup>
          ))}
        </Select>
      )}
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-slate-600">{t("University name")}</span>
        <input value={f.uq} onChange={(e) => set("uq", e.target.value)} placeholder={t("e.g. Amity")} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-[var(--cv-primary)] focus:outline-none" />
      </label>
      <Select label={t("Budget (total fees)")} value={f.budget} onChange={(v) => set("budget", v)}>
        {BUDGETS.map((b) => <option key={b.key} value={b.key}>{t(b.label)}</option>)}
      </Select>
      <Select label={t("Approval")} value={f.approval} onChange={(v) => set("approval", v)}>
        <option value="">{t("Any approval")}</option>
        {(facets.approvals || []).map((a) => <option key={a.name} value={a.name}>{a.name} ({a.count})</option>)}
        {f.approval && !(facets.approvals || []).some((a) => a.name === f.approval) && <option value={f.approval}>{f.approval}</option>}
      </Select>
      {(facets.modes || []).length > 1 && (
        <Select label={t("Mode")} value={f.mode} onChange={(v) => set("mode", v)}>
          <option value="">{t("Any mode")}</option>
          {facets.modes.map((m) => <option key={m} value={m}>{m}</option>)}
        </Select>
      )}
      {(facets.states || []).length > 0 && (
        <Select label={t("State")} value={f.state} onChange={(v) => set("state", v)}>
          <option value="">{t("All states")}</option>
          {facets.states.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      )}
      {active > 0 && (
        <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cv-primary)] hover:underline">
          <RotateCcw size={13} /> {t("Clear filters")}
        </button>
      )}
    </div>
  );

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mx-auto my-8 w-full max-w-[1400px] scroll-mt-28 px-5 lg:w-[90%]">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id={`${id}-title`} className="text-xl font-bold text-slate-900 sm:text-2xl">{title || t("Universities")}</h2>
          <p className="mt-0.5 text-sm text-slate-500" aria-live="polite">
            {subtitle ? `${subtitle} · ` : ""}{q.isPending ? t("Loading…") : t("{n} universities found", { n: total })}
            {facets.fee && ` · ${shortInr(facets.fee.min)} – ${shortInr(facets.fee.max)}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setShowFilters(true)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 lg:hidden">
            <Filter size={15} /> {t("Filters")}{active ? ` (${active})` : ""}
          </button>
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only sm:not-sr-only sm:text-slate-500">{t("Sort")}</span>
            <select value={f.sort} onChange={(e) => set("sort", e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm">
              {SORTS.map((s) => <option key={s.key} value={s.key}>{t(s.label)}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block" aria-label={t("Filters")}>
          <div className="sticky top-28 rounded-2xl border border-slate-200 bg-white p-4">{filters}</div>
        </aside>

        {showFilters && (
          <div className="fixed inset-0 z-50 flex items-end bg-black/40 lg:hidden" role="dialog" aria-modal="true" aria-label={t("Filters")} onClick={() => setShowFilters(false)}>
            <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-base font-bold">{t("Filters")}</p>
                <button type="button" onClick={() => setShowFilters(false)} aria-label={t("Close")} className="rounded-lg p-1 hover:bg-slate-100"><X size={20} /></button>
              </div>
              {filters}
              <button type="button" onClick={() => setShowFilters(false)} className="mt-4 w-full rounded-xl bg-[var(--cv-primary)] py-2.5 text-sm font-bold text-white">
                {t("Show {n} universities", { n: total })}
              </button>
            </div>
          </div>
        )}

        <div className={q.isFetching && !q.isFetchingNextPage ? "opacity-60 transition-opacity" : ""}>
          {q.isError ? (
            <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{t("Could not load universities.")} <button type="button" onClick={() => q.refetch()} className="font-semibold underline">{t("Try again")}</button></p>
          ) : q.isPending ? (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <li key={i} className="h-48 animate-pulse rounded-2xl bg-slate-100" />)}</ul>
          ) : rows.length ? (
            <>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {rows.map((u) => <li key={u._id}><UniversityCard u={u} courseSlug={course} /></li>)}
              </ul>
              {autoLoad && <div ref={sentinel} aria-hidden="true" />}
              {q.hasNextPage && (
                <div className="mt-5 text-center">
                  <button type="button" onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage} className="rounded-xl border border-[var(--cv-primary)] px-5 py-2 text-sm font-semibold text-[var(--cv-primary)] hover:bg-[var(--cv-primary)] hover:text-white disabled:opacity-60">
                    {q.isFetchingNextPage ? t("Loading…") : t("Show more universities")}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
              {t("No university matches these filters.")}{" "}
              {active > 0 && <button type="button" onClick={reset} className="font-semibold text-[var(--cv-primary)] underline">{t("Clear filters")}</button>}
            </div>
          )}
        </div>
      </div>
      <CompareTray courseSlug={course} />
    </section>
  );
}

// Reading the URL (for shareable filters) needs a Suspense boundary so the
// page around it can still be pre-rendered.
export default function UniversityFinder(props) {
  return (
    <Suspense fallback={<div id={props.id || "universities"} className="h-96 animate-pulse rounded-2xl bg-slate-100" />}>
      <Finder {...props} />
    </Suspense>
  );
}

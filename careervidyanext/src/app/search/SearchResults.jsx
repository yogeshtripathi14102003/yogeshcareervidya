"use client";
// Search results: tabs per type with counts, everything linked.
// The query lives in the URL (?q=&type=&domain=) so results can be shared and indexed.
import Link from "next/link";
import Image from "next/image";
import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData } from "@tanstack/react-query";
import { BookOpen, Building2, FileText, GraduationCap, Layers, Search } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { assetUrl } from "@/lib/api/assets.js";
import { useT } from "@/context/PreferencesContext.jsx";
import { catalogService } from "@/services";
import Breadcrumbs from "@/components/seo/Breadcrumbs.jsx";
import SearchBar from "@/features/catalog/components/SearchBar.jsx";
import CompareTray from "@/features/catalog/components/CompareTray.jsx";
import { CompareButton } from "@/features/catalog/components/Cards.jsx";
import { TYPE_LABEL } from "@/features/catalog/format.js";

const TABS = [
  { key: "", label: "All" },
  { key: "course", label: "Courses" },
  { key: "university", label: "Universities" },
  { key: "specialization", label: "Specializations" },
  { key: "blog", label: "Articles" },
];
const ICON = { course: GraduationCap, university: Building2, specialization: BookOpen, blog: FileText, domain: Layers };
const GROUP_TITLE = { domain: "Domains", course: "Courses", university: "Universities", specialization: "Specializations", blog: "Articles" };

function ResultCard({ r }) {
  const t = useT();
  const Icon = ICON[r.type] || Search;
  const img = assetUrl(r.image);
  return (
    <article className="flex h-full items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 transition hover:border-[var(--cv-primary)] hover:shadow-sm">
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-white">
        {img && r.type !== "blog" ? <Image src={img} alt="" fill sizes="48px" className="object-contain p-1" unoptimized={img.startsWith("/uploads/")} /> : <Icon size={20} className="text-[var(--cv-primary)]" />}
      </div>
      <div className="min-w-0 flex-1">
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{t(TYPE_LABEL[r.type])}</span>
        <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">
          <Link href={r.url} className="after:absolute after:inset-0 hover:text-[var(--cv-primary)]">{r.title}</Link>
        </h3>
        {r.subtitle && <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{r.subtitle}</p>}
      </div>
      {r.type === "university" && <CompareButton university={{ _id: r.id, name: r.title, slug: r.url.split("/").pop(), image: r.image }} className="relative z-10 shrink-0" />}
    </article>
  );
}

// Shown before anything is typed, so the page always has something to open.
function Popular() {
  const t = useT();
  const courses = useApiQuery(["catalog", "popular-courses"], () => catalogService.courses({ limit: 12 }), { staleTime: 5 * 60 * 1000 });
  const unis = useApiQuery(["catalog", "popular-universities"], () => catalogService.universities({ limit: 9 }), { staleTime: 5 * 60 * 1000 });
  const groups = [
    {
      key: "course", title: "Popular courses", q: courses,
      rows: (courses.data?.data || []).map((c) => ({ type: "course", id: c._id, title: c.name, subtitle: [c.domain?.name, c.duration].filter(Boolean).join(" · "), url: `/course/${c.slug}`, image: c.logo })),
    },
    {
      key: "university", title: "Top universities", q: unis,
      rows: (unis.data?.data || []).map((u) => ({ type: "university", id: u._id, title: u.name?.trim(), subtitle: "", url: `/university/${u.slug}`, image: u.image })),
    },
  ];
  return groups.map((g) => (
    <section key={g.key} aria-labelledby={`pop-${g.key}`} className="mt-8">
      <h2 id={`pop-${g.key}`} className="mb-3 text-lg font-bold text-slate-900">{t(g.title)}</h2>
      {g.q.isPending ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <li key={i} className="h-20 animate-pulse rounded-2xl bg-slate-100" />)}</ul>
      ) : g.q.isError ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{t("Could not load right now. Please refresh the page.")}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{g.rows.map((r) => <li key={r.id} className="relative"><ResultCard r={r} /></li>)}</ul>
      )}
    </section>
  ));
}

export default function SearchResults() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const q = params.get("q") || "";
  const type = params.get("type") || "";
  const domain = params.get("domain") || "";

  const setParam = useCallback((patch, { replace = false } = {}) => {
    const sp = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) (v ? sp.set(k, v) : sp.delete(k));
    const qs = sp.toString();
    router[replace ? "replace" : "push"](qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [router, pathname]);
  // Typing updates the results in place (replace, so Back isn't filled with every letter).
  const onSearch = useCallback((text, opts) => setParam({ q: text, type: "" }, { replace: !!opts?.live }), [setParam]);

  const res = useApiQuery(
    ["catalog", "search", q, type, domain],
    () => catalogService.search({ ...(q && { q }), ...(type && { type }), ...(domain && { domain }), limit: 50 }),
    { enabled: !!(q || domain), placeholderData: keepPreviousData, staleTime: 60 * 1000 }
  );
  const data = res.data;
  const counts = data?.counts || {};
  const all = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <main className="min-h-[70vh] bg-slate-50/50 pb-20">
      <div className="mx-auto w-full max-w-[1400px] px-5 pt-4 lg:w-[90%]">
        <Breadcrumbs items={[{ name: t("Search") }]} />
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {q ? t("Results for “{q}”", { q }) : t("Find your course and university")}
        </h1>
        <div className="mt-4 max-w-3xl">
          <SearchBar variant="page" live initialQuery={q} domain={domain} autoFocus onSearch={onSearch} />
        </div>

        {!q && !domain ? (
          <>
            <p className="mt-3 text-sm text-slate-500">{t("Type any course, university, specialization or topic — even a few letters.")}</p>
            <Popular />
          </>
        ) : (
          <>
            <div role="tablist" aria-label={t("Result type")} className="mt-5 flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none]">
              {TABS.map((tab) => {
                const n = tab.key ? counts[tab.key] || 0 : all;
                const on = type === tab.key;
                return (
                  <button key={tab.key || "all"} role="tab" type="button" aria-selected={on} onClick={() => setParam({ type: tab.key })} className={`shrink-0 border-b-2 px-3 py-2 text-sm font-semibold ${on ? "border-[var(--cv-primary)] text-[var(--cv-primary)]" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
                    {t(tab.label)} <span className="ml-0.5 rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{n}</span>
                  </button>
                );
              })}
            </div>

            <div className={`mt-5 ${res.isFetching ? "opacity-60 transition-opacity" : ""}`} aria-live="polite">
              {res.isError ? (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{t("Could not load right now. Please refresh the page.")}</p>
              ) : res.isPending ? (
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <li key={i} className="h-20 animate-pulse rounded-2xl bg-slate-100" />)}</ul>
              ) : !all ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <p className="text-base font-semibold text-slate-800">{t("Nothing found for “{q}”", { q })}</p>
                  <p className="mt-1 text-sm text-slate-500">{t("Try a shorter word (e.g. “MBA”), check the spelling, or talk to a counsellor.")}</p>
                  <Link href="/counselling" className="mt-4 inline-block rounded-xl bg-[var(--cv-primary)] px-5 py-2 text-sm font-bold text-white">{t("Get free counselling")}</Link>
                </div>
              ) : (
                <>
                {data?.approximate && <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{t("No exact match for “{q}” — showing the closest results.", { q })}</p>}
                {type ? (
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {(data?.results || []).map((r) => <li key={`${r.type}-${r.id}`} className="relative"><ResultCard r={r} /></li>)}
                </ul>
              ) : (
                ["domain", "course", "university", "specialization", "blog"].map((g) =>
                  data?.groups?.[g]?.length ? (
                    <section key={g} aria-labelledby={`grp-${g}`} className="mb-8">
                      <div className="mb-3 flex items-end justify-between">
                        <h2 id={`grp-${g}`} className="text-lg font-bold text-slate-900">{t(GROUP_TITLE[g])} <span className="text-sm font-medium text-slate-400">({counts[g]})</span></h2>
                        {counts[g] > data.groups[g].length && g !== "domain" && (
                          <button type="button" onClick={() => setParam({ type: g })} className="text-sm font-semibold text-[var(--cv-primary)] hover:underline">{t("See all")} →</button>
                        )}
                      </div>
                      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {data.groups[g].map((r) => <li key={`${r.type}-${r.id}`} className="relative"><ResultCard r={r} /></li>)}
                      </ul>
                    </section>
                  ) : null
                )
                )}
                </>
              )}
            </div>
          </>
        )}
      </div>
      <CompareTray />
    </main>
  );
}

"use client";
// /compare?ids=a,b,c&course=online-mba-1 — up to 4 universities side by side.
// Pick a course to compare its fees, duration and specializations at each one.
// The selection is shared with the "Compare" buttons on every other page.
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData } from "@tanstack/react-query";
import { BadgeCheck, Download, Lock, Plus, Star, Trophy, X } from "lucide-react";
import { toast } from "sonner";
import { useApiQuery, useDebounce } from "@/hooks";
import { assetUrl } from "@/lib/api/assets.js";
import { useT } from "@/context/PreferencesContext.jsx";
import { catalogService } from "@/services";
import { useApplyAction, useAuthDialog } from "@/features/auth";
import { useAuth } from "@/context/AuthContext.jsx";
import Breadcrumbs from "@/components/seo/Breadcrumbs.jsx";
import { useCompare, MAX_COMPARE } from "@/features/catalog/compareStore.js";
import { feeLabel } from "@/features/catalog/format.js";

function AddUniversity({ exclude, onAdd }) {
  const t = useT();
  const [q, setQ] = useState("");
  const dq = useDebounce(q.trim(), 200);
  const r = useApiQuery(["catalog", "search", "uni-pick", dq], () => catalogService.search({ q: dq, type: "university", limit: 8 }), { enabled: dq.length >= 2, staleTime: 60 * 1000 });
  const list = (r.data?.results || []).filter((u) => !exclude.includes(u.id));
  return (
    <div className="relative">
      <label className="sr-only" htmlFor="cmp-add">{t("Add a university")}</label>
      <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2">
        <Plus size={16} className="text-slate-400" />
        <input id="cmp-add" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Add a university…")} autoComplete="off" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </div>
      {dq.length >= 2 && (
        <ul className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
          {list.length ? list.map((u) => (
            <li key={u.id}>
              <button type="button" onClick={() => (onAdd({ _id: u.id, name: u.title, slug: u.url.split("/").pop(), image: u.image }), setQ(""))} className="w-full rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-50">
                <span className="font-medium text-slate-900">{u.title}</span>
                {u.subtitle && <span className="block truncate text-xs text-slate-500">{u.subtitle}</span>}
              </button>
            </li>
          )) : <li className="px-2.5 py-2 text-sm text-slate-500">{r.isFetching ? t("Searching…") : t("No university found")}</li>}
        </ul>
      )}
    </div>
  );
}

/** Shown instead of the comparison table until the visitor logs in. */
function LoginToCompare({ unis, loading }) {
  const t = useT();
  const { openAuth } = useAuthDialog();
  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <ul className="grid grid-cols-2 gap-3 border-b border-slate-100 p-4 sm:grid-cols-4">
        {(loading ? [1, 2] : unis).map((u, i) => {
          const img = u?.image ? assetUrl(u.image) : "";
          return (
            <li key={u?._id || i} className="flex items-center gap-2.5 rounded-xl border border-slate-100 p-2.5">
              <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                {img && <Image src={img} alt="" fill sizes="44px" className="object-contain p-1" unoptimized={img.startsWith("/uploads/")} />}
              </span>
              <span className={`line-clamp-2 text-sm font-semibold text-slate-900 ${loading ? "h-4 w-24 animate-pulse rounded bg-slate-100" : ""}`}>{u?.name}</span>
            </li>
          );
        })}
      </ul>
      <div className="relative px-5 py-10 text-center">
        <div className="pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" style={{ background: "repeating-linear-gradient(180deg, #f8fafc 0 44px, #fff 44px 88px)" }} />
        <div className="relative mx-auto max-w-md">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--cv-primary-light,#eef4ff)] text-[var(--cv-primary)]"><Lock size={22} aria-hidden="true" /></span>
          <h2 className="mt-3 text-lg font-bold text-slate-900">{t("Log in to see the full comparison")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("Fees, duration, approvals, specializations and more — side by side. Free, takes a minute.")}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => openAuth({ mode: "register", onSuccess: () => {} })} className="rounded-xl bg-[var(--cv-accent)] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90">{t("Sign up & compare")}</button>
            <button type="button" onClick={() => openAuth({ mode: "login", onSuccess: () => {} })} className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:border-[var(--cv-primary)]">{t("Login")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CompareInner() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const store = useCompare();
  const apply = useApplyAction();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const locked = !isAuthenticated;
  const [downloading, setDownloading] = useState(false);

  const urlIds = useMemo(() => (params.get("ids") || "").split(",").map((s) => s.trim()).filter((s) => /^[a-f\d]{24}$/i.test(s)).slice(0, MAX_COMPARE), [params]);
  const course = params.get("course") || "";
  // URL wins (shared links); otherwise use what the visitor picked on other pages.
  const ids = urlIds.length ? urlIds : store.list.map((u) => u._id);

  const setUrl = (nextIds, nextCourse = course) => {
    const sp = new URLSearchParams();
    if (nextIds.length) sp.set("ids", nextIds.join(","));
    if (nextCourse) sp.set("course", nextCourse);
    router.replace(`${pathname}${sp.toString() ? `?${sp}` : ""}`, { scroll: false });
  };
  useEffect(() => {
    if (!urlIds.length && store.list.length) setUrl(store.list.map((u) => u._id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const res = useApiQuery(["catalog", "compare", ids.join(","), course], () => catalogService.compare(ids, course || undefined), {
    enabled: ids.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
  const data = res.data;
  const unis = data?.universities || [];

  // Keep the shared selection in step with what is on screen.
  useEffect(() => {
    if (unis.length && unis.map((u) => u._id).join() !== store.list.map((u) => u._id).join()) {
      store.set(unis.map((u) => ({ _id: u._id, name: u.name, slug: u.slug, image: u.image })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const add = (u) => {
    if (ids.length >= MAX_COMPARE) return toast.error(t("You can compare up to {n} universities", { n: MAX_COMPARE }));
    setUrl([...ids, u._id]);
  };
  const remove = (id) => {
    store.remove(id);
    setUrl(ids.filter((x) => x !== id));
  };

  const fees = unis.map((u) => u.offering?.fees?.amount).filter((n) => n != null);
  const cheapest = fees.length > 1 ? Math.min(...fees) : null;
  const best = useMemo(() => {
    if (unis.length < 2) return null;
    const score = (u) => (u.approvals?.length || 0) * 3 + (u.rating || 0) * 2 + Math.min(u.courseCount || 0, 30) / 3 + (u.offering?.fees?.amount != null && cheapest != null ? (cheapest / u.offering.fees.amount) * 5 : 0);
    return [...unis].sort((a, b) => score(b) - score(a))[0]?._id;
  }, [unis, cheapest]);

  const rows = [
    ...(course
      ? [
          { label: t("Offers this course"), get: (u) => (u.offering?.offered ? "✓ " + t("Yes") : "✗ " + t("No")) },
          { label: t("Total fees"), get: (u) => (u.offering?.offered ? feeLabel(u.offering.fees) || "—" : "—"), highlight: (u) => cheapest != null && u.offering?.fees?.amount === cheapest },
          { label: t("Duration"), get: (u) => u.offering?.duration || "—" },
          { label: t("Mode"), get: (u) => u.offering?.mode || "—" },
          { label: t("Eligibility"), get: (u) => u.offering?.eligibility || "—" },
          { label: t("Specializations"), get: (u) => (u.offering?.specializations?.length ? u.offering.specializations.slice(0, 8).join(", ") + (u.offering.specializations.length > 8 ? "…" : "") : "—") },
        ]
      : []),
    { label: t("Approvals"), get: (u) => (u.approvals?.length ? u.approvals.join(", ") : "—") },
    { label: t("Rating"), get: (u) => (u.rating ? `${u.rating.toFixed(1)} / 5` : "—") },
    { label: t("Established"), get: (u) => u.establishedYear || "—" },
    { label: t("Location"), get: (u) => [u.location?.city, u.location?.state].filter(Boolean).join(", ") || "—" },
    { label: t("Courses offered"), get: (u) => u.courseCount || "—" },
    { label: t("EMI from"), get: (u) => u.emiFrom || "—" },
    { label: t("Exam mode"), get: (u) => u.examMode || "—" },
    { label: t("Learning platform"), get: (u) => (u.lmsFeatures?.length ? u.lmsFeatures.join(", ") : "—") },
    { label: t("Highlights"), get: (u) => (u.highlights?.length ? u.highlights.slice(0, 4).join(" • ") : "—") },
  ];

  const downloadPdf = async () => {
    setDownloading(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");
      const doc = new jsPDF({ orientation: "landscape" });
      doc.setFontSize(14);
      doc.text(`University comparison${data?.course ? ` — ${data.course.name}` : ""}`, 14, 14);
      // jsPDF's built-in fonts have no ₹ glyph.
      const clean = (v) => String(v ?? "").replace(/₹/g, "Rs. ").replace(/[✓✗]/g, "");
      autoTable(doc, {
        startY: 20,
        head: [["", ...unis.map((u) => u.name)]],
        body: rows.map((r) => [r.label, ...unis.map((u) => clean(r.get(u)))]),
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [24, 75, 140] },
        columnStyles: { 0: { fontStyle: "bold", cellWidth: 38 } },
      });
      doc.save("careervidya-university-comparison.pdf");
    } catch {
      toast.error(t("Could not create the PDF"));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="min-h-[70vh] bg-slate-50/50 pb-16">
      <div className="mx-auto w-full max-w-[1400px] px-5 pt-4 lg:w-[90%]">
        <Breadcrumbs items={[{ name: t("Compare universities") }]} />
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t("Compare universities")}</h1>
            <p className="text-sm text-slate-500">{t("Up to {n} universities side by side — pick a course to compare its fees.", { n: MAX_COMPARE })}</p>
          </div>
          {unis.length >= 2 && !locked && (
            <button type="button" onClick={downloadPdf} disabled={downloading} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-[var(--cv-primary)] disabled:opacity-60">
              <Download size={16} /> {downloading ? t("Creating PDF…") : t("Download PDF")}
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_280px]">
          <div className="max-w-md">{ids.length < MAX_COMPARE && <AddUniversity exclude={ids} onAdd={add} />}</div>
          {data?.commonCourses?.length > 0 && (
            <label className="block">
              <span className="sr-only">{t("Course")}</span>
              <select value={course} onChange={(e) => setUrl(ids, e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="">{t("Compare for a course…")}</option>
                {data.commonCourses.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </label>
          )}
        </div>

        {ids.length < 2 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-base font-semibold text-slate-800">{t("Add at least 2 universities to compare")}</p>
            <p className="mt-1 text-sm text-slate-500">{t("Use the box above, or the “Compare” button on any university card.")}</p>
            <Link href="/search?type=university&q=university" className="mt-4 inline-block rounded-xl bg-[var(--cv-primary)] px-5 py-2 text-sm font-bold text-white">{t("Browse universities")}</Link>
          </div>
        ) : res.isError ? (
          <p className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{t("Could not load the comparison.")}</p>
        ) : authLoading ? (
          <div className="mt-8 h-96 animate-pulse rounded-2xl bg-slate-100" />
        ) : locked ? (
          <LoginToCompare unis={unis} loading={res.isPending} />
        ) : res.isPending ? (
          <div className="mt-8 h-96 animate-pulse rounded-2xl bg-slate-100" />
        ) : (
          <div className={`mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white ${res.isFetching ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[720px] table-fixed text-left text-sm">
              <caption className="sr-only">{t("University comparison")}</caption>
              <thead>
                <tr className="align-top">
                  <th scope="col" className="sticky left-0 z-10 w-40 bg-white p-3 text-xs font-semibold uppercase text-slate-400">{data?.course?.name || t("All courses")}</th>
                  {unis.map((u) => {
                    const img = assetUrl(u.image);
                    return (
                      <th key={u._id} scope="col" className="relative p-3 font-normal">
                        <button type="button" onClick={() => remove(u._id)} aria-label={`${t("Remove")} ${u.name}`} className="absolute right-2 top-2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={16} /></button>
                        <div className="relative mb-2 h-14 w-14 overflow-hidden rounded-xl border border-slate-100">{img && <Image src={img} alt="" fill sizes="56px" className="object-contain p-1" unoptimized={img.startsWith("/uploads/")} />}</div>
                        <Link href={`/university/${u.slug}`} className="line-clamp-2 pr-6 font-bold text-slate-900 hover:text-[var(--cv-primary)]">{u.name}</Link>
                        {best === u._id && <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800"><Trophy size={12} /> {t("Best overall")}</span>}
                        {u.rating > 0 && <p className="mt-1 inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600"><Star size={12} fill="currentColor" /> {u.rating.toFixed(1)}</p>}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.label} className="align-top">
                    <th scope="row" className="sticky left-0 bg-slate-50 p-3 text-xs font-semibold text-slate-600">{r.label}</th>
                    {unis.map((u) => (
                      <td key={u._id} className={`p-3 text-slate-800 ${r.highlight?.(u) ? "bg-emerald-50 font-bold text-emerald-800" : ""}`}>
                        {r.label === t("Approvals") && u.approvals?.length ? (
                          <span className="flex flex-wrap gap-1">{u.approvals.map((a) => <span key={a} className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700"><BadgeCheck size={11} /> {a}</span>)}</span>
                        ) : (
                          r.get(u)
                        )}
                        {r.highlight?.(u) && <span className="ml-1 text-[10px] font-semibold uppercase">· {t("lowest")}</span>}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="sticky left-0 bg-slate-50 p-3" />
                  {unis.map((u) => (
                    <td key={u._id} className="p-3">
                      <button type="button" onClick={apply} className="w-full rounded-xl bg-[var(--cv-primary)] px-3 py-2 text-xs font-bold text-white hover:opacity-90">{t("Apply now")}</button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<main className="min-h-[70vh]" />}>
      <CompareInner />
    </Suspense>
  );
}

"use client";
// Catalog health: how well everything is linked, and what still needs attention.
import Link from "next/link";
import { AlertTriangle, BookOpen, Building2, FileText, GraduationCap, Layers, Link2 } from "lucide-react";
import { DataPanel, StatCard } from "@/components/dashboard";
import { useApiQuery } from "@/hooks";
import { catalogService } from "@/services";

export default function CatalogOverview({ onTab }) {
  const q = useApiQuery(["admin", "catalog", "report"], () => catalogService.admin.report());
  const r = q.data;
  const loading = q.isPending;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={GraduationCap} label="Courses" value={r?.courses} loading={loading} />
        <StatCard icon={Building2} label="Universities" value={r?.universities} loading={loading} tone="green" />
        <StatCard icon={Link2} label="University ↔ course links" value={r?.offerings} loading={loading} tone="amber" onClick={() => onTab("links")} />
        <StatCard icon={BookOpen} label="Specializations" value={r?.specializations} hint={r ? `${r.specializationsWithoutUniversity} without a university` : ""} loading={loading} tone="violet" onClick={() => onTab("specializations")} />
        <StatCard icon={FileText} label="Blogs linked" value={r ? `${r.blogsLinked} / ${r.blogs}` : undefined} loading={loading} onClick={() => onTab("blogs")} />
        <StatCard icon={Layers} label="Courses without domain" value={r?.coursesWithoutDomain?.length} loading={loading} tone={r?.coursesWithoutDomain?.length ? "red" : "green"} onClick={() => onTab("domains")} />
      </div>

      <DataPanel title="How the site stays connected" subtitle="Save once — every page that shows it updates by itself">
        <ul className="grid gap-3 p-4 text-sm text-slate-600 sm:grid-cols-2">
          <li><b className="text-slate-900">Universities ↔ courses:</b> add a course in the university form, or a university on the course — both pages, search, compare and filters show it.</li>
          <li><b className="text-slate-900">Specializations:</b> every specialization has its own page (<code>/course/&lt;course&gt;/&lt;specialization&gt;</code>). Tick which universities teach it.</li>
          <li><b className="text-slate-900">Blogs:</b> link a post to courses / universities — it appears under “Related articles” on those pages and links back.</li>
          <li><b className="text-slate-900">Coupons:</b> a coupon for a course + university shows on that course, university and specialization pages.</li>
        </ul>
      </DataPanel>

      {r?.coursesWithoutDomain?.length > 0 && (
        <DataPanel title="Courses without a domain" subtitle="They don’t appear under “Explore by domain” — set one in the Domains tab">
          <ul className="flex flex-wrap gap-2 p-4">{r.coursesWithoutDomain.map((c) => <li key={c._id} className="rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700">{c.name}</li>)}</ul>
        </DataPanel>
      )}

      {r?.unlinkedUniversityCourses?.length > 0 && (
        <DataPanel title="University courses with no matching course" count={r.unlinkedUniversityCourses.length} subtitle="These names in university forms don’t match any course, so they can’t link. Create the course, or rename the entry in the university form.">
          <ul className="divide-y divide-slate-100">
            {r.unlinkedUniversityCourses.map((u) => (
              <li key={u.name} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <span className="flex items-center gap-2 font-medium text-slate-800"><AlertTriangle size={14} className="text-amber-500" /> {u.name}</span>
                <span className="text-xs text-slate-500">{u.count} × — {u.universities.join(", ")}</span>
              </li>
            ))}
          </ul>
          <div className="border-t px-4 py-3"><Link href="/admin/add-course" className="text-xs font-semibold text-[var(--cv-primary)] hover:underline">+ Add a course</Link></div>
        </DataPanel>
      )}
    </div>
  );
}

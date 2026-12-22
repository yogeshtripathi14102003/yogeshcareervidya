"use client";
// Pick a course / university page to design (sections, order, SEO).
import Link from "next/link";
import { useMemo, useState } from "react";
import { LayoutTemplate } from "lucide-react";
import { DataPanel, FilterBar } from "@/components/dashboard";
import { useApiQuery } from "@/hooks";
import { catalogService } from "@/services";

export default function PagesAdmin() {
  const [kind, setKind] = useState("course");
  const [q, setQ] = useState("");
  const pickers = useApiQuery(["admin", "catalog", "pickers"], () => catalogService.admin.pickers());
  const list = useMemo(() => {
    const all = (kind === "course" ? pickers.data?.courses : pickers.data?.universities) || [];
    const s = q.trim().toLowerCase();
    return s ? all.filter((x) => x.name.toLowerCase().includes(s)) : all;
  }, [pickers.data, kind, q]);
  return (
    <DataPanel title="Design pages" subtitle="Add sections, reorder or hide blocks, set SEO — with a preview before saving. Specialization pages are designed from the Specializations tab.">
      <FilterBar search={q} onSearch={setQ} searchPlaceholder={`Search ${kind === "course" ? "courses" : "universities"}…`}>
        <div className="flex gap-1" role="tablist">
          {[["course", "Course pages"], ["university", "University pages"]].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)} className={`h-9 rounded-lg px-3 text-sm font-semibold ${kind === k ? "bg-[var(--cv-primary)] text-white" : "border border-slate-200 bg-white text-slate-600"}`}>{l}</button>
          ))}
        </div>
      </FilterBar>
      <ul className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((x) => (
          <li key={x._id}>
            <Link href={`/admin/catalog/page-builder?kind=${kind}&id=${x._id}`} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 hover:border-[var(--cv-primary)] hover:text-[var(--cv-primary)]">
              <span className="truncate">{x.name}</span>
              <LayoutTemplate size={15} className="shrink-0" />
            </Link>
          </li>
        ))}
        {pickers.isPending && <li className="text-sm text-slate-400">Loading…</li>}
      </ul>
    </DataPanel>
  );
}

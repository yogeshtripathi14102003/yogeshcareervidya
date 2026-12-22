"use client";
// Remark history / call audit for the signed-in counsellor.
import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react";
import { EmptyState, PageHeader, Panel, StatCard } from "@/components/dashboard";
import { useT } from "@/context/PreferencesContext.jsx";
import { AUDIT_PAGE_SIZE, RemarkAuditTable, todayIST, useRemarkAudit } from "@/features/counsellor-dashboard";

const SCOPES = [
  { id: "day", label: "Day" },
  { id: "month", label: "Month" },
  { id: "lifetime", label: "Lifetime" },
];

export default function RemarkHistoryPage() {
  const t = useT();
  const A = useRemarkAudit();
  const { stats } = A;
  const callsLabel = A.scope === "day" ? "Calls (selected day)" : A.scope === "month" ? "Calls (selected month)" : "Lifetime calls";

  const tabs = [
    { id: "all", label: "All leads", value: stats.pool, tone: "slate" },
    { id: "interacted", label: callsLabel, value: stats.calls, tone: "green" },
    { id: "no_remark", label: "No remark added", value: stats.noRemark, tone: "red" },
    { id: "pending", label: "Untouched", value: stats.untouched, tone: "amber" },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Remark history"
        subtitle="See who you called, what you noted, and who still needs a call."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 rounded-lg border bg-slate-100 p-1 text-[11px] font-bold">
              {SCOPES.map((s) => (
                <button key={s.id} onClick={() => A.setScope(s.id)} className={`rounded-md px-2.5 py-1 ${A.scope === s.id ? "bg-white text-primary shadow" : "text-slate-500"}`}>
                  {t(s.label)}
                </button>
              ))}
            </div>
            {A.scope !== "lifetime" && (
              <input type="date" value={A.date} onChange={(e) => A.setDate(e.target.value)} className="rounded-lg border bg-white px-3 py-1.5 text-xs font-bold outline-none focus:ring-2 focus:ring-primary/20" aria-label={t("Date")} />
            )}
            <button onClick={() => A.setDate(todayIST())} className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary-light">
              {t("Today")}
            </button>
            <button onClick={() => A.query.refetch()} disabled={A.query.isFetching} className="flex items-center gap-1 rounded-lg border bg-white p-2 text-xs font-bold text-slate-500 disabled:opacity-40">
              <RefreshCw size={13} className={A.query.isFetching ? "animate-spin" : ""} /> {t("Sync")}
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tabs.map((s) => (
          <StatCard key={s.id} label={s.label} value={s.value} tone={s.tone} loading={A.query.isPending} onClick={() => A.setFilter(s.id)} active={A.filter === s.id} />
        ))}
      </div>

      <Panel
        query={A.query}
        title={`${A.count} ${t("leads")}`}
        actions={
          <label className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={A.search} onChange={(e) => A.setSearch(e.target.value)} placeholder={t("Search name or phone…")} className="w-56 rounded-lg border py-1.5 pl-8 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary/20" />
          </label>
        }
        bodyClassName="!p-0"
      >
        {A.rows.length === 0 ? (
          <EmptyState message="No matching leads" />
        ) : (
          <>
            <RemarkAuditTable rows={A.rows} offset={(A.page - 1) * AUDIT_PAGE_SIZE} hideEntries={A.showNoRemark} />
            {A.totalPages > 1 && (
              <div className="flex items-center justify-between border-t bg-slate-50 p-3 text-xs">
                <span className="font-semibold text-slate-500">
                  {(A.page - 1) * AUDIT_PAGE_SIZE + 1}–{Math.min(A.page * AUDIT_PAGE_SIZE, A.count)} / {A.count}
                </span>
                <div className="flex items-center gap-2">
                  <button disabled={A.page <= 1} onClick={() => A.setPage((p) => p - 1)} className="rounded border bg-white p-1.5 disabled:opacity-30" aria-label={t("Previous")}>
                    <ChevronLeft size={14} />
                  </button>
                  <span className="min-w-[80px] text-center font-black text-slate-700">
                    {A.page} / {A.totalPages}
                  </span>
                  <button disabled={A.page >= A.totalPages} onClick={() => A.setPage((p) => p + 1)} className="rounded border bg-white p-1.5 disabled:opacity-30" aria-label={t("Next")}>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </Panel>
    </div>
  );
}

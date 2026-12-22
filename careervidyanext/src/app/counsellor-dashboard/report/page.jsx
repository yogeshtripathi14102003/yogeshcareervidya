"use client";
// Counsellor home: KPIs, status breakdown and a quick-edit lead list.
// Data: useMyLeads (features/counsellor-dashboard). UI: shared dashboard kit.
import { useState } from "react";
import { AlertCircle, CheckCircle, TrendingUp, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, Panel, StatCard } from "@/components/dashboard";
import { useDebounce } from "@/hooks";
import { useT } from "@/context/PreferencesContext.jsx";
import { ADMITTED, HOT, LEAD_STATUSES, LeadQuickRow, StatusBreakdown, pct, useMyLeads, useUpdateLead } from "@/features/counsellor-dashboard";

const input = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

export default function CounsellorReportPage() {
  const t = useT();
  const [month, setMonth] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounce(search, 350);

  // Totals across ALL of this counsellor's leads (one tiny request).
  const summary = useMyLeads({ month, limit: 1 });
  const list = useMyLeads({ month, status, search: q, page, limit: 10 });
  const update = useUpdateLead();

  const { total, counts } = summary;
  const admitted = counts[ADMITTED] || 0;
  const hot = counts[HOT] || 0;
  const chart = LEAD_STATUSES.map((s) => ({ name: t(s), value: counts[s] || 0 })).filter((d) => d.value > 0);
  const loading = summary.query.isPending;

  const pick = (s) => {
    setStatus(s);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Performance Dashboard"
        subtitle="Track your lead pipeline and performance"
        actions={
          <input
            type="month"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
            className={input}
            aria-label={t("Filter by month")}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Users} label="Total leads" value={total} loading={loading} onClick={() => pick("")} active={!status} />
        <StatCard icon={CheckCircle} tone="green" label="Admitted" value={admitted} loading={loading} onClick={() => pick(ADMITTED)} active={status === ADMITTED} />
        <StatCard icon={TrendingUp} tone="violet" label="Conversion rate" value={`${pct(admitted, total)}%`} loading={loading} />
        <StatCard icon={AlertCircle} tone="amber" label="Hot leads" value={hot} loading={loading} onClick={() => pick(HOT)} active={status === HOT} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title={status ? t(status) : "All leads"}
          subtitle={`${list.total} ${t("leads")}`}
          query={list.query}
          actions={
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t("Search name or phone…")}
              className={`${input} w-48`}
            />
          }
          bodyClassName="!p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="p-3">{t("Name")}</th>
                  <th className="p-3">{t("Status")}</th>
                  <th className="p-3">{t("Next action")}</th>
                  <th className="p-3 text-center">{t("Save")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.leads.map((l) => (
                  <LeadQuickRow key={l._id} lead={l} onSave={update.mutate} saving={update.isPending} />
                ))}
                {list.leads.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400">
                      {t("No leads found")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {list.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 p-3 text-sm">
              <button className="rounded-lg px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                ← {t("Previous")}
              </button>
              <span className="text-slate-500">
                {page} / {list.totalPages}
              </span>
              <button className="rounded-lg px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40" disabled={page >= list.totalPages} onClick={() => setPage((p) => p + 1)}>
                {t("Next")} →
              </button>
            </div>
          )}
        </Panel>

        <Panel title="Status distribution" query={summary.query}>
          <StatusBreakdown counts={counts} total={total} active={status} onSelect={pick} />
        </Panel>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Panel title="Leads by status" query={summary.query} empty={chart.length === 0}>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" fontSize={10} angle={-35} textAnchor="end" height={70} interval={0} />
                <YAxis fontSize={10} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="var(--cv-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Conversion summary" query={summary.query}>
          <div className="space-y-5">
            {[
              { label: "Conversion rate", value: pct(admitted, total), color: "bg-emerald-600" },
              { label: "Hot lead rate", value: pct(hot, total), color: "bg-accent" },
              { label: "Active leads", value: pct(total - admitted, total), color: "bg-primary" },
            ].map((r) => (
              <div key={r.label}>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">{t(r.label)}</span>
                  <span className="text-lg font-bold text-slate-900">{r.value}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200">
                  <div className={`h-2.5 rounded-full ${r.color}`} style={{ width: `${Math.min(r.value, 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

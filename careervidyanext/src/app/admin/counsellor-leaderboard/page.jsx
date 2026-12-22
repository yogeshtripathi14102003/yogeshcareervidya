"use client";
// Admin · Counsellor leaderboard: ranking by admissions or conversion, for a date range.
import { useMemo } from "react";
import { Award, Percent, Trophy, Users } from "lucide-react";
import {
  DataPanel, DataTable, DateRange, FilterBar, FilterSelect, PageHeader, RefreshButton, StatCard, TablePagination,
  matches, paginate, useTableState,
} from "@/components/dashboard";
import api from "@/lib/api";
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { useApiQuery } from "@/hooks";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function CounselorLeaderboardPage() {
  const tb = useTableState({ pageSize: 20, filters: { sortBy: "admissions", from: "", to: "" } });
  const { sortBy, from, to } = tb.filters;

  const q = useApiQuery(["admin", "leaderboard", sortBy, from, to], () =>
    api.get(ENDPOINTS.counselor.leaderboard, { params: { sortBy, fromDate: from || undefined, toDate: to || undefined } }).then((r) => r.data?.data || [])
  );
  const ranked = useMemo(() => (q.data || []).map((r, i) => ({ ...r, rank: i + 1 })), [q.data]);
  const filtered = useMemo(() => ranked.filter((r) => matches(r, tb.debouncedSearch, ["name", "email"])), [ranked, tb.debouncedSearch]);
  const view = paginate(filtered, tb);

  const sum = (k) => ranked.reduce((n, r) => n + (Number(r[k]) || 0), 0);
  const leads = sum("totalLeads");
  const admissions = sum("admissions");

  const columns = [
    { key: "rank", label: "Rank", className: "w-14", render: (r) => <span className="text-base font-bold text-slate-400">{MEDALS[r.rank - 1] || r.rank}</span> },
    {
      key: "name", label: "Counsellor", primary: true,
      render: (r) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{r.name || "—"}</p>
          {r.email && <p className="truncate text-xs text-slate-500">{r.email}</p>}
        </div>
      ),
    },
    { key: "totalLeads", label: "Leads", align: "right" },
    { key: "admissions", label: "Admissions", align: "right", render: (r) => <span className="font-semibold text-emerald-600">{r.admissions}</span> },
    { key: "lostLeads", label: "Lost", align: "right", render: (r) => <span className="text-rose-500">{r.lostLeads}</span> },
    {
      key: "conversionRate", label: "Conversion", align: "right",
      render: (r) => (
        <div className="ml-auto flex w-28 items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, Number(r.conversionRate) || 0)}%` }} />
          </div>
          <span className="w-10 text-right text-xs font-semibold">{r.conversionRate}%</span>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Counsellor leaderboard" subtitle="Who is converting the most leads." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Users} label="Counsellors" value={ranked.length} loading={q.isPending} />
        <StatCard icon={Trophy} label="Leads" value={leads} tone="violet" loading={q.isPending} />
        <StatCard icon={Award} label="Admissions" value={admissions} tone="green" loading={q.isPending} />
        <StatCard icon={Percent} label="Overall conversion" value={leads ? `${((admissions / leads) * 100).toFixed(1)}%` : "—"} tone="amber" loading={q.isPending} />
      </div>
      <DataPanel title="Ranking" count={filtered.length} actions={<RefreshButton query={q} />}>
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search counsellor…" dirty={tb.dirty} onClear={tb.reset}>
          <FilterSelect
            label="Rank by"
            value={sortBy}
            onChange={(v) => tb.setFilter("sortBy", v || "admissions")}
            options={[{ value: "admissions", label: "Admissions" }, { value: "conversion", label: "Conversion %" }]}
            allLabel={null}
          />
          <DateRange from={from} to={to} onChange={tb.setFilter} />
        </FilterBar>
        <DataTable
          columns={columns}
          rows={view.rows}
          rowKey="counselorId"
          pending={q.isPending}
          fetching={q.isFetching}
          error={q.isError}
          onRetry={q.refetch}
          emptyMessage="No lead data for this range"
        />
        <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>
    </div>
  );
}

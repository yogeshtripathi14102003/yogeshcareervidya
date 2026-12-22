"use client";
// Admin · Visitor analytics: totals, daily visits chart, course funnel, visitor list.
import { useMemo, useState } from "react";
import { CalendarDays, Eye, Globe, History, Users } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  DataPanel, DataTable, FilterBar, PageHeader, Panel, RefreshButton, RowAction, StatCard, TablePagination,
  matches, paginate, useTableState,
} from "@/components/dashboard";
import api from "@/lib/api";
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { useApiQuery } from "@/hooks";
import { visitorService } from "@/services";
import ViewVisitorModal from "@/app/admin/components/ViewVisitorModal.jsx";

const COURSE_SORTS = [
  { key: "views", label: "Top viewed" },
  { key: "conversion", label: "Top converted" },
  { key: "registrations", label: "Most registered" },
];

export default function VisitorDashboard() {
  const [courseSort, setCourseSort] = useState("views");
  const [viewing, setViewing] = useState(null);
  const tb = useTableState({ pageSize: 20 });

  const total = useApiQuery(["admin", "visitors", "total"], () => visitorService.total());
  const daily = useApiQuery(["admin", "visitors", "daily"], () => visitorService.daily());
  const visitors = useApiQuery(["admin", "visitors", "unique"], () => visitorService.unique());
  const courses = useApiQuery(["admin", "visitors", "courses", courseSort], () =>
    api.get(ENDPOINTS.analytics.topCourses, { params: { by: courseSort, limit: 10 } }).then((r) => r.data?.data || [])
  );

  // API: [{ _id: { date: "YYYY-MM-DD" (UTC) }, count }] newest first → chart wants oldest first.
  const days = useMemo(
    () => (daily.data || []).map((d) => ({ date: d._id?.date ?? String(d._id ?? ""), count: d.count || 0 })).sort((a, b) => a.date.localeCompare(b.date)),
    [daily.data]
  );
  const todayUTC = new Date().toISOString().slice(0, 10);
  const today = days.find((d) => d.date === todayUTC)?.count ?? 0;
  const last30 = days.slice(-30);

  const list = useMemo(() => (visitors.data || []).filter((v) => matches(v, tb.debouncedSearch, ["ip"])), [visitors.data, tb.debouncedSearch]);
  const view = paginate(list, tb);

  const courseCols = [
    { key: "name", label: "Course", primary: true, render: (c) => <span className="font-semibold text-slate-900">{c.name || c.slug || c.courseId}</span> },
    { key: "totalViews", label: "Views", align: "right" },
    { key: "uniqueVisitors", label: "Unique", align: "right" },
    { key: "brochureDownloads", label: "Brochure", align: "right" },
    { key: "applyClicks", label: "Apply clicks", align: "right" },
    { key: "registrations", label: "Registrations", align: "right" },
    { key: "conversionRate", label: "Conversion", align: "right", render: (c) => <span className="font-semibold">{c.conversionRate}%</span> },
  ];
  const visitorCols = [
    { key: "ip", label: "IP address", primary: true, render: (v) => <span className="font-mono text-xs">{v.ip}</span> },
    { key: "visits", label: "Visits", align: "right" },
    { key: "actions", label: "", align: "right", render: (v) => <RowAction icon={Eye} label="View" tone="blue" onClick={() => setViewing(v._id)} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Visitor analytics" subtitle="Website traffic and how courses convert." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Globe} label="Total visits" value={total.data ?? 0} loading={total.isPending} />
        <StatCard icon={CalendarDays} label="Today" value={today} tone="green" loading={daily.isPending} />
        <StatCard icon={Users} label="Unique visitors" value={visitors.data?.length ?? 0} tone="violet" loading={visitors.isPending} />
        <StatCard icon={History} label="Days tracked" value={days.length} tone="amber" loading={daily.isPending} />
      </div>

      <Panel title="Daily visits" subtitle="Last 30 days" query={daily} empty={!days.length}>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={last30} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
              <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
              <Tooltip />
              <Line type="monotone" dataKey="count" name="Visits" stroke="var(--cv-primary)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <DataPanel
        title="Course analytics"
        actions={
          <div className="flex flex-wrap gap-1.5">
            {COURSE_SORTS.map((o) => (
              <button
                key={o.key}
                onClick={() => setCourseSort(o.key)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${courseSort === o.key ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        }
      >
        <DataTable columns={courseCols} rows={courses.data || []} rowKey="courseId" pending={courses.isPending} fetching={courses.isFetching} error={courses.isError} onRetry={courses.refetch} emptyMessage="No course view data yet" />
      </DataPanel>

      <DataPanel title="Visitors" count={list.length} actions={<RefreshButton query={visitors} />}>
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search IP address…" dirty={tb.dirty} onClear={tb.reset} />
        <DataTable columns={visitorCols} rows={view.rows} numbered offset={view.offset} pending={visitors.isPending} fetching={visitors.isFetching} error={visitors.isError} onRetry={visitors.refetch} onRowClick={(v) => setViewing(v._id)} emptyMessage="No visitors found" />
        <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>

      {viewing && <ViewVisitorModal visitorId={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

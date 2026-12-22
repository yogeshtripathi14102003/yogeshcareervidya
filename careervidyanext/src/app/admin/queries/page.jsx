"use client";
// Admin · Website queries ("Get in touch"): search + date filter, select & bulk
// delete, details popup, Excel export of the filtered list.
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarCheck, Download, Eye, Inbox, MessageSquare, RefreshCw, Trash2 } from "lucide-react";
import {
  DataPanel, DataTable, DateRange, DetailGrid, FilterBar, PageHeader, RowAction, StatCard, TablePagination,
  fmtDate, inDateRange, matches, paginate, useTableState,
} from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import { useApiQuery } from "@/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { enquiryService } from "@/services";

const KEY = ["admin", "queries"];
const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

async function exportQueries(rows) {
  const XLSX = await import("xlsx");
  const data = rows.map((q, i) => ({
    "S.No": i + 1, Name: q.name, Mobile: q.mobile, Email: q.email, City: q.city, Course: q.course, Branch: q.branch,
    Message: q.message, Date: fmtDate(q.createdAt, true),
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), "Queries");
  XLSX.writeFile(wb, `queries_${todayIST()}.xlsx`);
}

export default function QueriesPage() {
  const qc = useQueryClient();
  const tb = useTableState({ pageSize: 20, filters: { from: "", to: "" } });
  const [picked, setPicked] = useState([]);
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // The API returns every query in one response.
  const q = useApiQuery(KEY, () => enquiryService.list());
  const all = useMemo(() => [...(q.data || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)), [q.data]);
  const filtered = useMemo(
    () => all.filter((x) => matches(x, tb.debouncedSearch, ["name", "email", "mobile", "city", "course", "branch"]) && inDateRange(x.createdAt, tb.filters.from, tb.filters.to)),
    [all, tb.debouncedSearch, tb.filters]
  );
  const view = paginate(filtered, tb);
  const today = todayIST();
  const todayCount = all.filter((x) => x.createdAt && new Date(x.createdAt).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) === today).length;

  const removeMany = async (ids) => {
    if (!ids.length || !window.confirm(`Delete ${ids.length} quer${ids.length > 1 ? "ies" : "y"}? This cannot be undone.`)) return;
    setDeleting(true);
    const results = await Promise.allSettled(ids.map((id) => enquiryService.remove(id)));
    const failed = results.filter((r) => r.status === "rejected").length;
    setDeleting(false);
    setPicked((p) => p.filter((id) => !ids.includes(id)));
    if (selected && ids.includes(selected._id)) setSelected(null);
    qc.invalidateQueries({ queryKey: KEY });
    if (failed) toast.error(`${failed} could not be deleted`);
    else toast.success(ids.length > 1 ? `${ids.length} queries deleted` : "Query deleted");
  };

  const columns = [
    {
      key: "name", label: "Name", primary: true,
      render: (x) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{x.name}</p>
          {x.email && <p className="truncate text-xs text-slate-500">{x.email}</p>}
        </div>
      ),
    },
    { key: "mobile", label: "Mobile", render: (x) => x.mobile && <a href={`tel:${x.mobile}`} onClick={(e) => e.stopPropagation()} className="text-primary hover:underline">{x.mobile}</a> },
    {
      key: "course", label: "Course",
      render: (x) => (x.course || x.branch) && (
        <div className="max-w-[14rem]">
          <p className="truncate">{x.course}</p>
          <p className="truncate text-xs text-slate-400">{x.branch}</p>
        </div>
      ),
    },
    { key: "city", label: "City", hideOnMobile: true },
    { key: "message", label: "Message", render: (x) => x.message && <p className="line-clamp-2 max-w-[18rem] text-xs text-slate-600">{x.message}</p> },
    { key: "createdAt", label: "Received", render: (x) => <span className="whitespace-nowrap">{fmtDate(x.createdAt, true)}</span> },
    {
      key: "actions", label: "", align: "right",
      render: (x) => (
        <div className="flex justify-end gap-1">
          <RowAction icon={Eye} label="View" tone="blue" onClick={() => setSelected(x)} />
          <RowAction icon={Trash2} label="Delete" tone="red" disabled={deleting} onClick={() => removeMany([x._id])} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Website queries" subtitle="Enquiries sent through the website's contact and query forms." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard icon={Inbox} label="Total queries" value={all.length} loading={q.isPending} />
        <StatCard icon={CalendarCheck} label="Today" value={todayCount} tone="green" loading={q.isPending} onClick={() => tb.setFilters({ from: today, to: today })} active={tb.filters.from === today && tb.filters.to === today} />
        <StatCard icon={MessageSquare} label="Matching filters" value={filtered.length} tone="violet" loading={q.isPending} />
      </div>

      <DataPanel
        title="All queries"
        count={filtered.length}
        actions={
          <>
            {picked.length > 0 && (
              <button onClick={() => removeMany(picked)} disabled={deleting} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-3 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60">
                <Trash2 size={15} /> {deleting ? "Deleting…" : `Delete ${picked.length}`}
              </button>
            )}
            <button onClick={() => q.refetch()} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">
              <RefreshCw size={15} className={q.isFetching ? "animate-spin" : ""} /> <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              onClick={() => (filtered.length ? exportQueries(filtered).catch(() => toast.error("Export failed")) : toast.info("Nothing to export"))}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Download size={15} /> Export Excel
            </button>
          </>
        }
      >
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search name, email, mobile, city, course…" dirty={tb.dirty} onClear={tb.reset}>
          <DateRange from={tb.filters.from} to={tb.filters.to} onChange={tb.setFilter} />
        </FilterBar>
        <DataTable
          columns={columns}
          rows={view.rows}
          numbered
          offset={view.offset}
          selection={{ selected: picked, onChange: setPicked }}
          pending={q.isPending}
          fetching={q.isFetching}
          error={q.isError}
          onRetry={q.refetch}
          onRowClick={setSelected}
          emptyMessage={tb.dirty ? "No queries match these filters" : "No queries yet"}
        />
        <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>

      {selected && (
        <Modal
          open
          onClose={() => setSelected(null)}
          title={selected.name || "Query"}
          size="lg"
          footer={
            <button onClick={() => removeMany([selected._id])} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700">
              <Trash2 size={14} /> Delete
            </button>
          }
        >
          <DetailGrid
            fields={[
              ["Name", selected.name], ["Mobile", selected.mobile], ["Email", selected.email], ["City", selected.city],
              ["Course", selected.course], ["Branch", selected.branch], ["Received", fmtDate(selected.createdAt, true)],
              ["Message", selected.message, true],
            ]}
          />
        </Modal>
      )}
    </div>
  );
}

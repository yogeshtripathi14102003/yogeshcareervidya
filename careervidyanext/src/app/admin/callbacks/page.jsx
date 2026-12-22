"use client";
// Admin · Callback & counselling requests: search, type/status/date filters,
// status changes in the table, details popup.
import { useMemo, useState } from "react";
import { CheckCircle2, Clock, Eye, Headphones, PhoneCall, RefreshCw, Trash2 } from "lucide-react";
import {
  Badge, DataPanel, DataTable, DateRange, DetailGrid, FilterBar, FilterSelect, PageHeader, RowAction, StatCard,
  TablePagination, fmtDate, inDateRange, matches, paginate, useTableState,
} from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import { useApiMutation, useApiQuery } from "@/hooks";
import { callbackService } from "@/services";

const TYPES = ["Request Call Back", "Book Counselling"];
const STATUSES = ["Pending", "Contacted", "Closed"];
const STATUS_TONE = { Pending: "amber", Contacted: "blue", Closed: "green" };
const KEY = ["admin", "callbacks"];

export default function AdminCallbacksPage() {
  const tb = useTableState({ pageSize: 20, filters: { type: "", status: "", from: "", to: "" } });
  const [selected, setSelected] = useState(null);

  const q = useApiQuery(KEY, () => callbackService.list().then((d) => (Array.isArray(d) ? d : [])));
  const all = useMemo(() => [...(q.data || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)), [q.data]);

  const filtered = useMemo(() => {
    const { type, status, from, to } = tb.filters;
    return all.filter(
      (c) =>
        matches(c, tb.debouncedSearch, ["fullName", "mobileNumber", "email", "course", "state"]) &&
        (!type || c.inquiryType === type) &&
        (!status || (c.status || "Pending") === status) &&
        inDateRange(c.createdAt, from, to)
    );
  }, [all, tb.debouncedSearch, tb.filters]);
  const view = paginate(filtered, tb);

  const setStatus = useApiMutation(({ id, status }) => callbackService.setStatus(id, status), {
    success: (_r) => "Status updated",
    invalidate: [KEY],
  });
  const remove = useApiMutation((id) => callbackService.remove(id), { success: "Entry deleted", invalidate: [KEY] });

  const count = (fn) => all.filter(fn).length;

  const columns = [
    {
      key: "fullName", label: "Name", primary: true,
      render: (c) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{c.fullName}</p>
          {c.email && <p className="truncate text-xs text-slate-500">{c.email}</p>}
        </div>
      ),
    },
    { key: "mobileNumber", label: "Phone", render: (c) => c.mobileNumber && <a href={`tel:${c.mobileNumber}`} onClick={(e) => e.stopPropagation()} className="text-primary hover:underline">{c.mobileNumber}</a> },
    { key: "inquiryType", label: "Type", render: (c) => c.inquiryType && <Badge tone={c.inquiryType === "Book Counselling" ? "violet" : "blue"}>{c.inquiryType}</Badge> },
    { key: "course", label: "Course", hideOnMobile: true },
    {
      key: "preferred", label: "Preferred time",
      render: (c) => (c.preferredDate || c.preferredTime) && <span className="whitespace-nowrap">{[c.preferredDate && fmtDate(c.preferredDate), c.preferredTime].filter(Boolean).join(" · ")}</span>,
    },
    {
      key: "status", label: "Status",
      render: (c) => (
        <select
          value={c.status || "Pending"}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setStatus.mutate({ id: c._id, status: e.target.value })}
          className={`rounded-full border px-2 py-1 text-xs font-semibold outline-none ${{ Pending: "border-amber-200 bg-amber-50 text-amber-700", Contacted: "border-blue-200 bg-blue-50 text-blue-700", Closed: "border-emerald-200 bg-emerald-50 text-emerald-700" }[c.status || "Pending"]}`}
          aria-label="Change status"
        >
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      ),
    },
    { key: "createdAt", label: "Received", render: (c) => <span className="whitespace-nowrap">{fmtDate(c.createdAt, true)}</span> },
    {
      key: "actions", label: "", align: "right",
      render: (c) => (
        <div className="flex justify-end gap-1">
          <RowAction icon={Eye} label="View details" tone="blue" onClick={() => setSelected(c)} />
          <RowAction icon={Trash2} label="Delete" tone="red" onClick={() => window.confirm("Delete this request?") && remove.mutate(c._id)} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Callback requests" subtitle="Call-back and counselling requests sent from the website." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={PhoneCall} label="Total" value={all.length} loading={q.isPending} onClick={() => tb.setFilters({ type: "", status: "", from: "", to: "" })} />
        <StatCard icon={Headphones} label="Counselling" value={count((c) => c.inquiryType === "Book Counselling")} tone="violet" loading={q.isPending} onClick={() => tb.setFilter("type", "Book Counselling")} active={tb.filters.type === "Book Counselling"} />
        <StatCard icon={Clock} label="Pending" value={count((c) => (c.status || "Pending") === "Pending")} tone="amber" loading={q.isPending} onClick={() => tb.setFilter("status", "Pending")} active={tb.filters.status === "Pending"} />
        <StatCard icon={CheckCircle2} label="Closed" value={count((c) => c.status === "Closed")} tone="green" loading={q.isPending} onClick={() => tb.setFilter("status", "Closed")} active={tb.filters.status === "Closed"} />
      </div>

      <DataPanel
        title="All requests"
        count={filtered.length}
        actions={
          <button onClick={() => q.refetch()} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            <RefreshCw size={15} className={q.isFetching ? "animate-spin" : ""} /> <span className="hidden sm:inline">Refresh</span>
          </button>
        }
      >
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search name, phone, email, course…" dirty={tb.dirty} onClear={tb.reset}>
          <FilterSelect label="Type" value={tb.filters.type} onChange={(v) => tb.setFilter("type", v)} options={TYPES} allLabel="All types" />
          <FilterSelect label="Status" value={tb.filters.status} onChange={(v) => tb.setFilter("status", v)} options={STATUSES} allLabel="All statuses" />
          <DateRange from={tb.filters.from} to={tb.filters.to} onChange={tb.setFilter} />
        </FilterBar>
        <DataTable
          columns={columns}
          rows={view.rows}
          numbered
          offset={view.offset}
          pending={q.isPending}
          fetching={q.isFetching}
          error={q.isError}
          onRetry={q.refetch}
          onRowClick={setSelected}
          emptyMessage={tb.dirty ? "No requests match these filters" : "No callback requests yet"}
        />
        <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>

      {selected && (
        <Modal
          open
          onClose={() => setSelected(null)}
          title={selected.fullName || "Request"}
          size="lg"
          footer={
            <>
              {STATUSES.filter((s) => s !== (selected.status || "Pending")).map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setStatus.mutate({ id: selected._id, status: s });
                    setSelected({ ...selected, status: s });
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Mark {s.toLowerCase()}
                </button>
              ))}
            </>
          }
        >
          <DetailGrid
            fields={[
              ["Name", selected.fullName], ["Phone", selected.mobileNumber], ["Email", selected.email], ["Gender", selected.gender],
              ["Course", selected.course], ["State", selected.state], ["Type", selected.inquiryType],
              ["Status", <Badge key="s" tone={STATUS_TONE[selected.status || "Pending"]}>{selected.status || "Pending"}</Badge>],
              ["Preferred date", selected.preferredDate && fmtDate(selected.preferredDate)], ["Preferred time", selected.preferredTime],
              ["Received", fmtDate(selected.createdAt, true)], ["Address", selected.fullAddress, true],
            ]}
          />
        </Modal>
      )}
    </div>
  );
}

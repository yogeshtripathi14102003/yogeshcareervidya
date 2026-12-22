"use client";
// Admin · Job applications: search + status filter, status change in the table,
// resume/document viewer, e-mail the applicant.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Briefcase, CalendarClock, Eye, FileText, Mail, Paperclip, RefreshCw, Trash2, UserCheck } from "lucide-react";
import {
  DataPanel, DataTable, DateRange, FilterBar, FilterSelect, PageHeader, RowAction, StatCard, TablePagination,
  fmtDate, inDateRange, matches, paginate, useTableState,
} from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import { useApiMutation, useApiQuery } from "@/hooks";
import { applicationService } from "@/services";
import Sendemailfrom from "../components/sendemailfrom.jsx";

const STATUSES = ["Pending", "Reviewed", "Interview Scheduled", "Rejected", "Hired"];
const STATUS_STYLE = {
  Pending: "border-amber-200 bg-amber-50 text-amber-700",
  Reviewed: "border-blue-200 bg-blue-50 text-blue-700",
  "Interview Scheduled": "border-violet-200 bg-violet-50 text-violet-700",
  Rejected: "border-rose-200 bg-rose-50 text-rose-700",
  Hired: "border-emerald-200 bg-emerald-50 text-emerald-700",
};
const KEY = ["admin", "applications"];

/** Shows a PDF/image inline (direct fetch, then the same-site file proxy); other files get an "open in new tab" link. */
function FileViewer({ file, onClose }) {
  const [state, setState] = useState({ url: "", error: false });
  const raw = String(file.url || "").replace("http://", "https://").replace("/fl_attachment", "").replace("fl_attachment/", "");

  useEffect(() => {
    let blobUrl = "";
    let cancelled = false;
    const path = raw.toLowerCase().split("?")[0];
    if (/\.(jpg|jpeg|png|webp|gif)$/.test(path)) setState({ url: raw, error: false });
    else if (!path.endsWith(".pdf")) setState({ url: "", error: true });
    else {
      const asBlob = async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        blobUrl = URL.createObjectURL(new Blob([await res.blob()], { type: "application/pdf" }));
        return blobUrl;
      };
      fetch(raw)
        .then(asBlob)
        .catch(() => fetch(`/api/file-proxy?url=${encodeURIComponent(raw)}`).then(asBlob))
        .then((url) => !cancelled && setState({ url, error: false }))
        .catch(() => !cancelled && setState({ url: "", error: true }));
    }
    return () => {
      cancelled = true;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [raw]);

  return (
    <Modal open onClose={onClose} title={file.title} size="xl">
      <div className="h-[70vh] overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
        {state.error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm text-slate-600">This file can&apos;t be shown here.</p>
            <a href={raw} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">
              Open in a new tab
            </a>
          </div>
        ) : state.url ? (
          <iframe src={state.url} title={file.title} className="h-full w-full bg-white" />
        ) : (
          <div className="cv-skeleton h-full w-full" />
        )}
      </div>
    </Modal>
  );
}

export default function ApplicationManagementPage() {
  const tb = useTableState({ pageSize: 20, filters: { status: "", from: "", to: "" } });
  const [file, setFile] = useState(null);
  const [mailTo, setMailTo] = useState("");

  const q = useApiQuery(KEY, () => applicationService.list());
  const all = useMemo(() => [...(q.data || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)), [q.data]);
  const filtered = useMemo(
    () =>
      all.filter(
        (a) =>
          matches(a, tb.debouncedSearch, ["name", "email", "phone", "experience", "expectedSalary", "noticePeriod"]) &&
          (!tb.filters.status || (a.status || "Pending") === tb.filters.status) &&
          inDateRange(a.createdAt, tb.filters.from, tb.filters.to)
      ),
    [all, tb.debouncedSearch, tb.filters]
  );
  const view = paginate(filtered, tb);
  const count = (s) => all.filter((a) => (a.status || "Pending") === s).length;

  const setStatus = useApiMutation(({ id, status }) => applicationService.setStatus(id, status), { success: "Status updated", invalidate: [KEY] });
  const remove = useApiMutation((id) => applicationService.remove(id), { success: "Application deleted", invalidate: [KEY] });

  const fileLink = (url, title, Icon, label) =>
    url ? (
      <button onClick={(e) => (e.stopPropagation(), setFile({ url, title }))} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
        <Icon size={13} /> {label}
      </button>
    ) : (
      <span className="text-xs text-slate-400">—</span>
    );

  const columns = [
    {
      key: "name", label: "Applicant", primary: true,
      render: (a) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{a.name || "—"}</p>
          {a.email && <p className="truncate text-xs text-slate-500">{a.email}</p>}
        </div>
      ),
    },
    { key: "phone", label: "Phone", render: (a) => a.phone && <a href={`tel:${a.phone}`} onClick={(e) => e.stopPropagation()} className="whitespace-nowrap text-primary hover:underline">{a.phone}</a> },
    {
      key: "exp", label: "Experience",
      render: (a) => (
        <div className="whitespace-nowrap text-xs">
          <p>{a.experience ? `${a.experience} yrs` : "—"}</p>
          <p className="text-slate-400">{a.noticePeriod != null && a.noticePeriod !== "" ? `${a.noticePeriod} days notice` : ""}</p>
        </div>
      ),
    },
    { key: "expectedSalary", label: "Expected salary", hideOnMobile: true },
    {
      key: "files", label: "Files",
      render: (a) => (
        <div className="flex flex-col items-start gap-1">
          {fileLink(a.resume, `${a.name || "Applicant"} · Resume`, FileText, "Resume")}
          {a.additionalDocument && fileLink(a.additionalDocument, `${a.name || "Applicant"} · Document`, Paperclip, "Document")}
        </div>
      ),
    },
    {
      key: "status", label: "Status",
      render: (a) => (
        <select
          value={a.status || "Pending"}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setStatus.mutate({ id: a._id, status: e.target.value })}
          className={`rounded-full border px-2 py-1 text-xs font-semibold outline-none ${STATUS_STYLE[a.status || "Pending"] || STATUS_STYLE.Pending}`}
          aria-label="Change status"
        >
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      ),
    },
    { key: "createdAt", label: "Applied", render: (a) => <span className="whitespace-nowrap">{fmtDate(a.createdAt, true)}</span> },
    {
      key: "actions", label: "", align: "right",
      render: (a) => (
        <div className="flex justify-end gap-1">
          {a.email && <RowAction icon={Mail} label="Send e-mail" tone="green" onClick={() => setMailTo(a.email)} />}
          <Link href={`/admin/applications/${a._id}`} onClick={(e) => e.stopPropagation()} title="View" aria-label="View" className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50">
            <Eye size={16} />
          </Link>
          <RowAction icon={Trash2} label="Delete" tone="red" onClick={() => window.confirm("Delete this application?") && remove.mutate(a._id)} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Job applications" subtitle="Applications sent from the careers page." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Briefcase} label="Total" value={all.length} loading={q.isPending} onClick={() => tb.setFilter("status", "")} active={!tb.filters.status} />
        <StatCard icon={RefreshCw} label="Pending" value={count("Pending")} tone="amber" loading={q.isPending} onClick={() => tb.setFilter("status", "Pending")} active={tb.filters.status === "Pending"} />
        <StatCard icon={CalendarClock} label="Interview scheduled" value={count("Interview Scheduled")} tone="violet" loading={q.isPending} onClick={() => tb.setFilter("status", "Interview Scheduled")} active={tb.filters.status === "Interview Scheduled"} />
        <StatCard icon={UserCheck} label="Hired" value={count("Hired")} tone="green" loading={q.isPending} onClick={() => tb.setFilter("status", "Hired")} active={tb.filters.status === "Hired"} />
      </div>

      <DataPanel
        title="All applications"
        count={filtered.length}
        actions={
          <button onClick={() => q.refetch()} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            <RefreshCw size={15} className={q.isFetching ? "animate-spin" : ""} /> <span className="hidden sm:inline">Refresh</span>
          </button>
        }
      >
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search name, email, phone, salary, experience…" dirty={tb.dirty} onClear={tb.reset}>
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
          emptyMessage={tb.dirty ? "No applications match these filters" : "No applications yet"}
        />
        <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>

      {mailTo && <Sendemailfrom toEmail={mailTo} onClose={() => setMailTo("")} />}
      {file && <FileViewer file={file} onClose={() => setFile(null)} />}
    </div>
  );
}

"use client";
// Admin · Job applications: search + status filter, status change in the table,
// resume/document viewer, e-mail the applicant.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

const blobError = async (err) => {
  // Error bodies come back as Blob (responseType "blob"): read the server's message.
  try {
    const text = await err?.response?.data?.text?.();
    return JSON.parse(text)?.message;
  } catch {
    return "";
  }
};

/**
 * Opens an applicant's resume / document inside the admin panel.
 * The file comes through our own API (works even for PDFs the file host blocks):
 * PDF → built-in PDF viewer, image → image, Word → embedded Office viewer.
 */
/** Word (.docx) rendered right here in the page — the file never leaves our site. */
function DocxView({ blob, onFail }) {
  const box = useRef(null);
  useEffect(() => {
    let off = false;
    import("docx-preview")
      .then(({ renderAsync }) => renderAsync(blob, box.current, undefined, { inWrapper: true, ignoreLastRenderedPageBreak: true }))
      .catch(() => !off && onFail());
    return () => {
      off = true;
    };
  }, [blob, onFail]);
  return <div ref={box} className="h-full overflow-auto bg-slate-100" />;
}

function FileViewer({ file, onClose }) {
  const [state, setState] = useState({ loading: true, url: "", kind: "", error: "", blob: null });
  const docxFailed = useCallback(() => setState((s) => ({ ...s, kind: "other" })), []);

  useEffect(() => {
    let blobUrl = "";
    let cancelled = false;
    setState({ loading: true, url: "", kind: "", error: "" });
    applicationService
      .file(file.id, file.field)
      .then((blob) => {
        if (cancelled) return;
        blobUrl = URL.createObjectURL(blob);
        const type = blob.type || "";
        const kind = type === "application/pdf" ? "pdf" : type.startsWith("image/") ? "image" : /word|officedocument|msword/.test(type) ? "office" : "other";
        setState({ loading: false, url: blobUrl, kind, error: "", blob });
      })
      .catch(async (err) => {
        if (cancelled) return;
        const msg = (await blobError(err)) || "This file could not be loaded.";
        setState({ loading: false, url: "", kind: "", error: msg });
      });
    return () => {
      cancelled = true;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [file.id, file.field]);

  const download = state.url && (
    <a href={state.url} download={`${file.title.replace(/[^\w-]+/g, "_")}`} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
      Download
    </a>
  );

  return (
    <Modal open onClose={onClose} title={file.title} size="xl" footer={download || undefined}>
      <div className="h-[75vh] overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
        {state.loading ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">Opening file…</div>
        ) : state.error ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
            <p className="text-sm font-semibold text-slate-800">{state.error}</p>
            <p className="text-xs text-slate-500">You can e-mail the applicant from the list to ask for the file again.</p>
          </div>
        ) : state.kind === "pdf" ? (
          <iframe src={`${state.url}#toolbar=1&view=FitH`} title={file.title} className="h-full w-full bg-white" />
        ) : state.kind === "image" ? (
          <div className="flex h-full items-center justify-center overflow-auto bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={state.url} alt={file.title} className="max-h-full max-w-full object-contain" />
          </div>
        ) : state.kind === "office" && /openxmlformats/.test(state.blob?.type || "") ? (
          <DocxView blob={state.blob} onFail={docxFailed} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm text-slate-600">This file type can&apos;t be previewed. Download it to open.</p>
            {download}
          </div>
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

  const fileLink = (a, field, title, Icon, label) =>
    a[field] ? (
      <button onClick={(e) => (e.stopPropagation(), setFile({ id: a._id, field, url: a[field], title }))} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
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
          {fileLink(a, "resume", `${a.name || "Applicant"} · Resume`, FileText, "Resume")}
          {a.additionalDocument && fileLink(a, "additionalDocument", `${a.name || "Applicant"} · Document`, Paperclip, "Document")}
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

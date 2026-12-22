"use client";
// Admin · Newsletter: campaign log (with per-email delivery details), subscribers
// (server-side paging/search/status, Excel/CSV export) and compose & send.
import { useMemo, useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronRight, Download, Mail, MousePointerClick, Send, Trash2, TrendingUp, UserCheck, Users } from "lucide-react";
import {
  ActionButton, Badge, DataPanel, DataTable, FilterBar, FilterSelect, PageHeader, RefreshButton, RowAction, StatCard,
  TablePagination, fmtDate, paginate, useTableState,
} from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import api, { getErrorMessage } from "@/lib/api";
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { useApiMutation, useApiQuery } from "@/hooks";

const N = ENDPOINTS.newsletter;
const TABS = [
  { key: "campaigns", label: "Campaigns" },
  { key: "subscribers", label: "Subscribers" },
  { key: "compose", label: "Send new" },
];
const ANALYTICS_KEY = ["admin", "newsletter", "analytics"];
const LOGS_KEY = ["admin", "newsletter", "logs"];

export default function NewsletterPage() {
  const [tab, setTab] = useState("campaigns");
  const a = useApiQuery(ANALYTICS_KEY, () => api.get(N.analytics).then((r) => r.data?.data || {}));
  const s = a.data || {};

  return (
    <div className="space-y-5">
      <PageHeader title="Newsletter" subtitle="Subscribers, campaigns and delivery stats." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Users} label="Total subscribers" value={s.totalSubscribers ?? 0} loading={a.isPending} />
        <StatCard icon={UserCheck} label="Active & confirmed" value={s.activeSubscribers ?? 0} tone="green" loading={a.isPending} />
        <StatCard icon={TrendingUp} label="New this month" value={s.newThisMonth ?? 0} tone="violet" loading={a.isPending} />
        <StatCard icon={MousePointerClick} label="Avg open / click" value={`${s.avgOpenRate ?? 0}% / ${s.avgClickRate ?? 0}%`} tone="amber" loading={a.isPending} />
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-[var(--dash-border)] bg-white p-1 sm:inline-flex">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === t.key ? "bg-primary text-white shadow-sm" : "text-slate-600 hover:bg-slate-50"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "campaigns" && <CampaignsTab />}
      {tab === "subscribers" && <SubscribersTab />}
      {tab === "compose" && <ComposeTab onSent={() => setTab("campaigns")} />}
    </div>
  );
}

/* ───────────── campaigns ───────────── */

const CAMPAIGN_TONE = { sent: "green", failed: "red" };

function CampaignsTab() {
  const tb = useTableState({ pageSize: 20 });
  const [open, setOpen] = useState(null);
  const q = useApiQuery(LOGS_KEY, () => api.get(N.logs).then((r) => r.data?.logs || []));
  const list = useMemo(() => (q.data || []).filter((l) => !tb.debouncedSearch || String(l.subject || "").toLowerCase().includes(tb.debouncedSearch.toLowerCase())), [q.data, tb.debouncedSearch]);
  const view = paginate(list, tb);

  const columns = [
    { key: "subject", label: "Subject", primary: true, render: (l) => <span className="font-semibold text-slate-900">{l.subject}</span> },
    { key: "totalRecipients", label: "Recipients", align: "right" },
    {
      key: "status", label: "Status",
      render: (l) => (
        <div className="flex items-center gap-1.5">
          <Badge tone={CAMPAIGN_TONE[l.status] || "amber"}>{l.status}</Badge>
          {l.status !== "pending" && <span className="whitespace-nowrap text-[11px] text-slate-400">{l.successCount} ok · {l.failedCount} failed</span>}
        </div>
      ),
    },
    { key: "openRate", label: "Open rate", align: "right", render: (l) => `${l.openRate ?? 0}%` },
    { key: "clickRate", label: "Click rate", align: "right", render: (l) => `${l.clickRate ?? 0}%` },
    { key: "sentAt", label: "Sent", render: (l) => <span className="whitespace-nowrap">{fmtDate(l.sentAt, true)}</span> },
    {
      key: "actions", label: "", align: "right",
      render: (l) => (
        <button onClick={(e) => (e.stopPropagation(), setOpen(l))} className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline">
          Details <ChevronRight size={13} />
        </button>
      ),
    },
  ];

  return (
    <DataPanel title="Campaigns" count={list.length} actions={<RefreshButton query={q} />}>
      <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search subject…" dirty={tb.dirty} onClear={tb.reset} />
      <DataTable columns={columns} rows={view.rows} numbered offset={view.offset} pending={q.isPending} fetching={q.isFetching} error={q.isError} onRetry={q.refetch} onRowClick={setOpen} emptyMessage="No campaigns sent yet" />
      <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      {open && <DeliveriesModal campaign={open} onClose={() => setOpen(null)} />}
    </DataPanel>
  );
}

function DeliveriesModal({ campaign, onClose }) {
  const tb = useTableState({ pageSize: 20 });
  const q = useApiQuery(["admin", "newsletter", "deliveries", campaign._id], () => api.get(N.logDeliveries(campaign._id)).then((r) => r.data?.deliveries || []));
  const view = paginate(q.data || [], tb);
  const tick = (v) => (v ? <span className="font-semibold text-emerald-600">✓</span> : <span className="text-slate-300">—</span>);
  const columns = [
    { key: "email", label: "Email", primary: true },
    {
      key: "status", label: "Status",
      render: (d) => (
        <span title={d.error || undefined}>
          <Badge tone={d.status === "sent" ? "green" : "red"}>{d.status}</Badge>
        </span>
      ),
    },
    { key: "openedAt", label: "Opened", align: "center", render: (d) => tick(d.openedAt) },
    { key: "clickedAt", label: "Clicked", align: "center", render: (d) => tick(d.clickedAt) },
  ];
  return (
    <Modal open onClose={onClose} title={`${campaign.subject} · delivery log`} size="lg">
      <DataTable columns={columns} rows={view.rows} pending={q.isPending} error={q.isError} onRetry={q.refetch} emptyMessage="No delivery records" skeletonRows={4} />
      <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
    </Modal>
  );
}

/* ───────────── subscribers (server-side paging) ───────────── */

const SUB_STATUS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Unsubscribed" },
  { value: "unverified", label: "Unverified" },
];

function SubscribersTab() {
  const tb = useTableState({ pageSize: 20, filters: { status: "" } });
  const key = ["admin", "newsletter", "subscribers", tb.params];
  const q = useApiQuery(key, () => api.get(N.subscribers, { params: tb.params }).then((r) => ({ rows: r.data?.subscribers || [], total: r.data?.total || 0 })), {
    placeholderData: keepPreviousData,
  });
  const remove = useApiMutation((id) => api.delete(N.subscriberById(id)), {
    success: "Subscriber removed",
    invalidate: [["admin", "newsletter", "subscribers"], ANALYTICS_KEY],
  });

  const exportAs = async (format) => {
    try {
      const res = await api.get(N.export, { params: { format, status: tb.filters.status || undefined }, responseType: "blob" });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = res.headers["content-disposition"]?.match(/filename="(.+)"/)?.[1] || `subscribers.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getErrorMessage(err, "Export failed. Please try again."));
    }
  };

  const columns = [
    { key: "email", label: "Email", primary: true, render: (s) => <span className="font-medium text-slate-900">{s.email}</span> },
    { key: "isActive", label: "Status", render: (s) => (s.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="slate">Unsubscribed</Badge>) },
    { key: "verified", label: "Verified", render: (s) => (s.verified ? <Badge tone="blue">Verified</Badge> : <Badge tone="amber">Unverified</Badge>) },
    { key: "createdAt", label: "Subscribed", render: (s) => <span className="whitespace-nowrap">{fmtDate(s.createdAt)}</span> },
    { key: "actions", label: "", align: "right", render: (s) => <RowAction icon={Trash2} label="Remove" tone="red" onClick={() => window.confirm(`Remove ${s.email}?`) && remove.mutate(s._id)} /> },
  ];

  return (
    <DataPanel
      title="Subscribers"
      count={q.data?.total}
      actions={
        <>
          <RefreshButton query={q} />
          <ActionButton icon={Download} variant="success" onClick={() => exportAs("xlsx")}>Excel</ActionButton>
          <ActionButton icon={Download} onClick={() => exportAs("csv")}>CSV</ActionButton>
        </>
      }
    >
      <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search by email…" dirty={tb.dirty} onClear={tb.reset}>
        <FilterSelect label="Status" value={tb.filters.status} onChange={(v) => tb.setFilter("status", v)} options={SUB_STATUS} allLabel="All subscribers" />
      </FilterBar>
      <DataTable
        columns={columns}
        rows={q.data?.rows || []}
        numbered
        offset={(tb.page - 1) * tb.pageSize}
        pending={q.isPending}
        fetching={q.isFetching}
        error={q.isError}
        onRetry={q.refetch}
        emptyMessage={tb.dirty ? "No subscribers match these filters" : "No subscribers yet"}
      />
      <TablePagination page={tb.page} pageSize={tb.pageSize} total={q.data?.total || 0} onPage={tb.setPage} onPageSize={tb.setPageSize} />
    </DataPanel>
  );
}

/* ───────────── compose ───────────── */

const field = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[var(--cv-primary)] focus:ring-2 focus:ring-[var(--cv-primary)]/15";

function ComposeTab({ onSent }) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const send = useApiMutation(() => api.post(N.send, { subject, body }), {
    success: (res) => res?.data?.msg || "Sending started",
    invalidate: [LOGS_KEY, ANALYTICS_KEY],
    onSuccess: () => {
      setSubject("");
      setBody("");
      onSent?.();
    },
  });

  const submit = (e) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) return toast.error("Please enter both subject and content");
    if (window.confirm("Send this newsletter to every active, confirmed subscriber?")) send.mutate();
  };

  return (
    <section className="cv-card max-w-3xl p-5">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
        <Send size={16} className="text-primary" /> Compose campaign
      </h3>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Subject</span>
          <input className={field} placeholder="Enter subject…" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Content (HTML supported)</span>
          <textarea className={`${field} min-h-[240px] font-mono`} placeholder="Write the newsletter body… you can use basic HTML tags." value={body} onChange={(e) => setBody(e.target.value)} />
          <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
            <Mail size={11} /> An unsubscribe link and open-tracking pixel are added automatically; links are tracked for clicks.
          </span>
        </label>
        <ActionButton type="submit" icon={Send} variant="primary" disabled={send.isPending}>
          {send.isPending ? "Sending…" : "Send newsletter"}
        </ActionButton>
      </form>
    </section>
  );
}

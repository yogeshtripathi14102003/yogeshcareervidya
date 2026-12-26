"use client";
// Admin · Newsletter: campaign log (with per-email delivery details), subscribers
// (server-side paging/search/status, Excel/CSV export) and compose & send.
import { useEffect, useMemo, useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronRight, Download, Eye, FlaskConical, Loader2, Mail, Monitor, MousePointerClick, Send, Smartphone, Trash2, TrendingUp, UserCheck, Users } from "lucide-react";
import {
  ActionButton, Badge, DataPanel, DataTable, FilterBar, FilterSelect, PageHeader, RefreshButton, RowAction, StatCard,
  TablePagination, fmtDate, paginate, useTableState,
} from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import api, { getErrorMessage } from "@/lib/api";
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { useApiMutation, useApiQuery } from "@/hooks";
import { useAuth } from "@/context/AuthContext.jsx";
import BlogEditor, { uploadInlineDataImages } from "@/features/blog/components/BlogEditor.jsx";
import { cleanEditorHtml, isEditorEmpty } from "@/features/blog/utils/blocksToHtml.js";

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
      {tab === "compose" && <ComposeTab stats={s} onSent={() => setTab("campaigns")} />}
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
const DRAFT_KEY = "newsletterDraft.v1";

// Email-ready body: real spaces, and pasted data: images uploaded as links.
const readyBody = async (html) => uploadInlineDataImages(cleanEditorHtml(html));

function ComposeTab({ stats, onSent }) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("confirmed");
  const [preview, setPreview] = useState(null); // { subject, html, recipients, body }
  const [building, setBuilding] = useState(false);

  // keep a draft while writing
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (d) {
        setSubject(d.subject || "");
        setBody(d.body || "");
        setAudience(d.audience || "confirmed");
      }
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ subject, body, audience }));
      } catch {
        /* ignore */
      }
    }, 500);
    return () => clearTimeout(t);
  }, [subject, body, audience]);

  const counts = { confirmed: stats?.activeSubscribers ?? 0, all: stats?.allActiveSubscribers ?? stats?.activeSubscribers ?? 0 };

  const openPreview = async () => {
    if (!subject.trim() || isEditorEmpty(body)) return toast.error("Please enter both subject and content");
    setBuilding(true);
    try {
      const ready = await readyBody(body);
      if (ready !== cleanEditorHtml(body)) setBody(ready);
      const res = await api.post(N.preview, { subject, body: ready });
      setPreview({ ...(res.data?.data || {}), body: ready });
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not build the preview."));
    } finally {
      setBuilding(false);
    }
  };

  const clear = () => {
    if (!window.confirm("Clear this newsletter and start again?")) return;
    setSubject("");
    setBody("");
    localStorage.removeItem(DRAFT_KEY);
  };

  return (
    <section className="cv-card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Send size={16} className="text-primary" /> Compose campaign
        </h3>
        <button type="button" onClick={clear} className="text-xs font-semibold text-slate-400 hover:text-red-600">
          Clear
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Subject</span>
            <input className={field} placeholder="What is this email about?" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} />
          </label>
          <div>
            <span className="mb-1 block text-sm font-medium text-slate-700">Content</span>
            <BlogEditor value={body} onChange={setBody} placeholder="Write the newsletter… add images, links or a table anywhere." minHeight={320} />
            <span className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-400">
              <Mail size={11} /> An unsubscribe link and open tracking are added automatically; links are tracked for clicks. Videos go out as a “Watch the video” button.
            </span>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Send to</p>
            {[
              { k: "confirmed", title: "Confirmed subscribers", hint: "Active, and confirmed their email (recommended)", n: counts.confirmed },
              { k: "all", title: "All active subscribers", hint: "Everyone not unsubscribed, confirmed or not", n: counts.all },
            ].map((o) => (
              <label key={o.k} className={`mb-2 flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition ${audience === o.k ? "border-[var(--cv-primary)] bg-[var(--cv-primary-light)]" : "border-slate-200 hover:bg-slate-50"}`}>
                <input type="radio" name="audience" className="mt-0.5" checked={audience === o.k} onChange={() => setAudience(o.k)} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-900">
                    {o.title} <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-primary shadow-sm">{o.n}</span>
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-500">{o.hint}</span>
                </span>
              </label>
            ))}
            <p className="text-[11px] text-slate-400">People who unsubscribed never get it.</p>
          </div>

          <ActionButton type="button" icon={building ? Loader2 : Eye} spin={building} variant="primary" disabled={building} onClick={openPreview}>
            {building ? "Preparing…" : "Preview & send"}
          </ActionButton>
          <p className="text-[11px] text-slate-500">You see the email exactly as subscribers will, can send yourself a test, then send it to everyone.</p>
        </aside>
      </div>

      {preview && (
        <PreviewModal
          preview={preview}
          audience={audience}
          count={counts[audience]}
          onClose={() => setPreview(null)}
          onSent={() => {
            setPreview(null);
            setSubject("");
            setBody("");
            localStorage.removeItem(DRAFT_KEY);
            onSent?.();
          }}
        />
      )}
    </section>
  );
}

function PreviewModal({ preview, audience, count, onClose, onSent }) {
  const { user } = useAuth();
  const [device, setDevice] = useState("desktop");
  const [testEmail, setTestEmail] = useState(user?.email || "");
  const recipients = preview.recipients?.[audience] ?? count;

  const test = useApiMutation(() => api.post(N.sendTest, { subject: preview.subject, body: preview.body, testEmail }), {
    success: (res) => res?.data?.msg || "Test email sent",
  });
  const send = useApiMutation(() => api.post(N.send, { subject: preview.subject, body: preview.body, audience }), {
    success: (res) => res?.data?.msg || "Sending started",
    invalidate: [LOGS_KEY, ANALYTICS_KEY],
    onSuccess: onSent,
  });

  const sendAll = () => {
    if (!recipients) return toast.error("No subscribers in this audience yet");
    if (window.confirm(`Send "${preview.subject}" to ${recipients} subscriber${recipients === 1 ? "" : "s"}?`)) send.mutate();
  };

  return (
    <Modal open onClose={onClose} title="Email preview" size="xl">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
          <div className="min-w-0 text-sm">
            <p className="truncate">
              <span className="text-slate-500">Subject: </span>
              <span className="font-semibold text-slate-900">{preview.subject}</span>
            </p>
            <p className="text-xs text-slate-500">From CareerVidya · to {recipients} {audience === "all" ? "active" : "confirmed"} subscriber{recipients === 1 ? "" : "s"}</p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            {[
              ["desktop", Monitor, "Desktop"],
              ["mobile", Smartphone, "Phone"],
            ].map(([k, Icon, label]) => (
              <button key={k} type="button" onClick={() => setDevice(k)} className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${device === k ? "bg-slate-900 text-white" : "text-slate-600"}`}>
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-center rounded-xl bg-slate-100 p-2 sm:p-3">
          <iframe
            title="Newsletter preview"
            sandbox="allow-popups"
            srcDoc={`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank"><style>body{margin:0;background:#fff}</style></head><body>${preview.html || ""}</body></html>`}
            className="h-[42vh] min-h-[280px] rounded-lg border border-slate-200 bg-white shadow-sm transition-all"
            style={{ width: device === "mobile" ? 375 : "100%", maxWidth: "100%" }}
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-end">
            <label className="min-w-0 flex-1 sm:max-w-xs">
              <span className="mb-1 block text-xs font-medium text-slate-600">Send a test to</span>
              <input className={field} type="email" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="you@example.com" />
            </label>
            <ActionButton type="button" icon={test.isPending ? Loader2 : FlaskConical} spin={test.isPending} disabled={test.isPending || !testEmail.trim()} onClick={() => test.mutate()}>
              {test.isPending ? "Sending test…" : "Send test"}
            </ActionButton>
          </div>
          <div className="flex gap-2">
            <ActionButton type="button" onClick={onClose}>Back to edit</ActionButton>
            <ActionButton type="button" icon={send.isPending ? Loader2 : Send} spin={send.isPending} variant="primary" disabled={send.isPending || !recipients} onClick={sendAll}>
              {send.isPending ? "Sending…" : `Send to ${recipients} subscriber${recipients === 1 ? "" : "s"}`}
            </ActionButton>
          </div>
        </div>
      </div>
    </Modal>
  );
}

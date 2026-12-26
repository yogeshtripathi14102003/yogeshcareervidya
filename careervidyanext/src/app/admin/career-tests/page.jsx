"use client";
// Admin · Career Finder tests: the tests (create / edit / delete) and every student's
// result, with their answers.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData } from "@tanstack/react-query";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Badge, DataPanel, DataTable, FilterBar, FilterSelect, PageHeader, RefreshButton, RowAction, StatCard, TablePagination, fmtDate, useTableState,
} from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import { useApiMutation, useApiQuery } from "@/hooks";
import { assessmentService } from "@/services";
import { ClipboardList, Compass, Users } from "lucide-react";

const LIST_KEY = ["admin", "career-tests"];
const TABS = [
  { key: "tests", label: "Tests" },
  { key: "results", label: "Student results" },
];

export default function CareerTestsPage() {
  const [tab, setTab] = useState("tests");
  const q = useApiQuery(LIST_KEY, assessmentService.adminList);
  const tests = q.data || [];
  const totalAttempts = tests.reduce((s, t) => s + (t.attemptCount || 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Career Finder tests"
        subtitle="Write the questions, the answers and how each answer points to a career path. Students who are logged in take the test and get a report."
        actions={
          <Link href="/admin/career-tests/new" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90">
            <Plus size={14} /> New test
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard icon={Compass} label="Tests" value={tests.length} loading={q.isPending} />
        <StatCard icon={ClipboardList} label="Live on the site" value={tests.filter((t) => t.isActive && t.questionCount && t.resultCount).length} tone="green" loading={q.isPending} />
        <StatCard icon={Users} label="Tests taken" value={totalAttempts} tone="violet" loading={q.isPending} />
      </div>
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-[var(--dash-border)] bg-white p-1 sm:inline-flex">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === t.key ? "bg-primary text-white shadow-sm" : "text-slate-600 hover:bg-slate-50"}`}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "tests" ? <TestsTab q={q} /> : <ResultsTab tests={tests} />}
    </div>
  );
}

function TestsTab({ q }) {
  const router = useRouter();
  const remove = useApiMutation((id) => assessmentService.remove(id), { success: "Test deleted", invalidate: [LIST_KEY] });
  const edit = (t) => router.push(`/admin/career-tests/${t._id}`);

  const columns = [
    { key: "title", label: "Test", primary: true, render: (t) => <span className="font-semibold text-slate-900">{t.title}</span> },
    { key: "questionCount", label: "Questions", align: "right" },
    { key: "resultCount", label: "Result paths", align: "right" },
    { key: "attemptCount", label: "Taken", align: "right", render: (t) => t.attemptCount || 0 },
    {
      key: "isActive", label: "Status",
      render: (t) =>
        !t.isActive ? <Badge tone="slate">Hidden</Badge> : !t.questionCount || !t.resultCount ? <Badge tone="amber">Incomplete</Badge> : <Badge tone="green">Live</Badge>,
    },
    { key: "order", label: "Order", align: "right" },
    {
      key: "actions", label: "", align: "right",
      render: (t) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <a href={`/why-careervidya/career-finder/${t.slug}`} target="_blank" rel="noreferrer" title="Open on site" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100">
            <ExternalLink size={15} />
          </a>
          <RowAction icon={Pencil} label="Edit" onClick={() => edit(t)} />
          <RowAction icon={Trash2} label="Delete" tone="red" onClick={() => window.confirm(`Delete "${t.title}"? Results already taken stay saved.`) && remove.mutate(t._id)} />
        </div>
      ),
    },
  ];

  return (
    <DataPanel title="Tests" count={q.data?.length} actions={<RefreshButton query={q} />}>
      <DataTable columns={columns} rows={q.data || []} numbered pending={q.isPending} fetching={q.isFetching} error={q.isError} onRetry={q.refetch} onRowClick={edit} emptyMessage="No tests yet. Click “New test” and load a sample to start." />
    </DataPanel>
  );
}

function ResultsTab({ tests }) {
  const tb = useTableState({ pageSize: 20, filters: { assessment: "" } });
  const [open, setOpen] = useState(null);
  const params = { page: tb.page, limit: tb.pageSize, search: tb.debouncedSearch || undefined, assessment: tb.filters.assessment || undefined };
  const q = useApiQuery(["admin", "career-tests", "attempts", params], () => assessmentService.attempts(params).then((r) => ({ rows: r.data || [], total: r.meta?.total || 0 })), {
    placeholderData: keepPreviousData,
  });
  const testOptions = useMemo(() => tests.map((t) => ({ value: t._id, label: t.title })), [tests]);

  const columns = [
    {
      key: "userName", label: "Student", primary: true,
      render: (a) => (
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">{a.userName || "—"}</p>
          <p className="text-[11px] text-slate-500">{[a.userEmail, a.userMobile].filter(Boolean).join(" · ")}</p>
        </div>
      ),
    },
    { key: "assessmentTitle", label: "Test" },
    {
      key: "top", label: "Best match",
      render: (a) => (
        <span className="font-semibold" style={{ color: a.top?.color }}>
          {a.top?.name} {a.scores?.[0] && <span className="text-xs text-slate-400">({a.scores[0].percent}%)</span>}
        </span>
      ),
    },
    { key: "createdAt", label: "Taken", render: (a) => <span className="whitespace-nowrap">{fmtDate(a.createdAt, true)}</span> },
  ];

  return (
    <DataPanel title="Student results" count={q.data?.total} actions={<RefreshButton query={q} />}>
      <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search name, email or mobile…" dirty={tb.dirty} onClear={tb.reset}>
        <FilterSelect label="Test" value={tb.filters.assessment} onChange={(v) => tb.setFilter("assessment", v)} options={testOptions} allLabel="All tests" />
      </FilterBar>
      <DataTable columns={columns} rows={q.data?.rows || []} numbered offset={(tb.page - 1) * tb.pageSize} pending={q.isPending} fetching={q.isFetching} error={q.isError} onRetry={q.refetch} onRowClick={setOpen} emptyMessage="No one has taken a test yet" />
      <TablePagination page={tb.page} pageSize={tb.pageSize} total={q.data?.total || 0} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      {open && <AttemptModal id={open._id} onClose={() => setOpen(null)} />}
    </DataPanel>
  );
}

function AttemptModal({ id, onClose }) {
  const q = useApiQuery(["admin", "career-tests", "attempt", id], () => assessmentService.attempt(id));
  const a = q.data;
  return (
    <Modal open onClose={onClose} title={a ? `${a.userName || "Student"} · ${a.assessmentTitle}` : "Result"} size="lg">
      {!a ? (
        <p className="p-4 text-sm text-slate-500">{q.isError ? "Could not load this result." : "Loading…"}</p>
      ) : (
        <div className="space-y-5">
          <div className="rounded-lg border border-slate-200 p-3 text-sm">
            <p className="text-xs text-slate-500">{[a.userEmail, a.userMobile].filter(Boolean).join(" · ")} · {fmtDate(a.createdAt, true)}</p>
            <p className="mt-1">
              Best match: <strong style={{ color: a.top?.color }}>{a.top?.name}</strong>
            </p>
            <div className="mt-3 space-y-2">
              {(a.scores || []).map((s, i) => (
                <div key={s.key}>
                  <div className="flex justify-between text-xs">
                    <span>{s.name}</span>
                    <span className="font-semibold">{s.percent}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${Math.max(2, s.percent)}%`, background: i === 0 ? a.top?.color || "#0b3d91" : "#94a3b8" }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Answers</p>
            <ol className="space-y-2 text-sm">
              {(a.answers || []).map((x, i) => (
                <li key={i} className="rounded-lg bg-slate-50 px-3 py-2">
                  <p className="font-medium text-slate-800">
                    {i + 1}. {x.questionText}
                  </p>
                  <p className="text-slate-600">→ {(x.optionTexts || []).join(", ")}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </Modal>
  );
}

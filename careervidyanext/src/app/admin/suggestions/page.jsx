"use client";
// Admin · "Suggest me a university" submissions: every answer, OTP status, source page,
// the CRM lead it created or updated, and the universities we suggested.
import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, ListChecks, RefreshCw, ShieldCheck, UserPlus } from "lucide-react";
import {
  Badge, DataPanel, DataTable, DateRange, DetailGrid, FilterBar, FilterSelect, PageHeader, RowAction, StatCard,
  TablePagination, fmtDate, useTableState,
} from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import { useApiQuery } from "@/hooks";
import { suggestService } from "@/services";
import QuestionnaireCard from "@/features/suggest/QuestionnaireCard.jsx";

const inr = (n) => (n > 0 ? `₹${Number(n).toLocaleString("en-IN")}` : "—");

export default function AdminSuggestionsPage() {
  const tb = useTableState({ pageSize: 20, filters: { course: "", verified: "", from: "", to: "" } });
  const [selected, setSelected] = useState(null);

  const params = useMemo(() => {
    const { search, ...rest } = tb.params;
    return { ...rest, ...(search && { q: search }) };
  }, [tb.params]);
  const q = useApiQuery(["admin", "suggestions", params], () => suggestService.list(params), { placeholderData: (prev) => prev });
  const rows = q.data?.data || [];
  const total = q.data?.meta?.pagination?.total ?? 0;

  const options = useApiQuery(["suggest", "options"], suggestService.options, { staleTime: 5 * 60 * 1000 });
  const courseOptions = useMemo(() => (options.data?.degrees || []).flatMap((d) => d.courses.map((c) => ({ value: c.slug, label: c.name }))), [options.data]);

  const detail = useApiQuery(["admin", "suggestion", selected?._id], () => suggestService.get(selected._id), { enabled: !!selected?._id });
  const doc = detail.data || selected;

  const columns = [
    {
      key: "name", label: "Student", primary: true,
      render: (s) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{s.contact?.name}</p>
          <p className="truncate text-xs text-slate-500">{s.contact?.email}</p>
        </div>
      ),
    },
    { key: "mobile", label: "Phone", render: (s) => s.contact?.mobile && <a href={`tel:${s.contact.mobile}`} onClick={(e) => e.stopPropagation()} className="text-primary hover:underline">{s.contact.mobile}</a> },
    {
      key: "course", label: "Course",
      render: (s) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-800">{s.courseName}</p>
          <p className="truncate text-xs text-slate-500">{s.helpMeDecide ? "Help me decide" : s.specializationName}</p>
        </div>
      ),
    },
    { key: "budget", label: "Budget", hideOnMobile: true, render: (s) => s.budget?.label },
    { key: "working", label: "Working", hideOnMobile: true, render: (s) => <Badge tone={s.working ? "blue" : "slate"}>{s.working ? "Yes" : "No"}</Badge> },
    { key: "otp", label: "OTP", render: (s) => (s.phoneVerified || s.emailVerified ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Not verified</Badge>) },
    { key: "lead", label: "CRM lead", hideOnMobile: true, render: (s) => (s.lead ? <Badge tone={s.leadIsNew ? "violet" : "blue"}>{s.leadIsNew ? "New lead" : "Existing lead"}</Badge> : <Badge tone="red">Not created</Badge>) },
    { key: "createdAt", label: "Submitted", render: (s) => <span className="whitespace-nowrap">{fmtDate(s.createdAt, true)}</span> },
    { key: "actions", label: "", align: "right", render: (s) => <RowAction icon={Eye} label="View details" tone="blue" onClick={() => setSelected(s)} /> },
  ];

  const onPage = rows.length;
  return (
    <div className="space-y-5">
      <PageHeader title="University suggestions" subtitle="Students who filled the “Suggest me a university” questionnaire. Each one is also a lead in the CRM." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard icon={ListChecks} label="Submissions" value={total} loading={q.isPending} onClick={tb.reset} />
        <StatCard icon={ShieldCheck} label="OTP verified (this page)" value={rows.filter((s) => s.phoneVerified || s.emailVerified).length} tone="green" loading={q.isPending} />
        <StatCard icon={UserPlus} label="New leads (this page)" value={onPage ? rows.filter((s) => s.leadIsNew).length : 0} tone="violet" loading={q.isPending} />
      </div>

      <DataPanel
        title="All submissions"
        count={total}
        actions={
          <button onClick={() => q.refetch()} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            <RefreshCw size={15} className={q.isFetching ? "animate-spin" : ""} /> <span className="hidden sm:inline">Refresh</span>
          </button>
        }
      >
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search name, phone, email, request ID…" dirty={tb.dirty} onClear={tb.reset}>
          <FilterSelect label="Course" value={tb.filters.course} onChange={(v) => tb.setFilter("course", v)} options={courseOptions} allLabel="All courses" />
          <FilterSelect label="OTP" value={tb.filters.verified} onChange={(v) => tb.setFilter("verified", v)} options={[{ value: "yes", label: "Verified" }, { value: "no", label: "Not verified" }]} allLabel="Any OTP status" />
          <DateRange from={tb.filters.from} to={tb.filters.to} onChange={tb.setFilter} />
        </FilterBar>
        <DataTable
          columns={columns}
          rows={rows}
          numbered
          offset={(tb.page - 1) * tb.pageSize}
          pending={q.isPending}
          fetching={q.isFetching}
          error={q.isError}
          onRetry={q.refetch}
          onRowClick={setSelected}
          emptyMessage={tb.dirty ? "No submissions match these filters" : "No submissions yet"}
        />
        <TablePagination page={tb.page} pageSize={tb.pageSize} total={total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>

      {selected && doc && (
        <Modal open onClose={() => setSelected(null)} title={`${doc.contact?.name || "Submission"} · ${doc.code}`} size="lg">
          <div className="space-y-5">
            <DetailGrid
              fields={[
                ["Name", doc.contact?.name], ["Phone", doc.contact?.mobile], ["Email", doc.contact?.email],
                ["State", doc.contact?.state], ["City", doc.contact?.city],
                ["Submitted", fmtDate(doc.createdAt, true)],
                ["Source page", doc.sourceDetails?.page], ["Campaign", [doc.sourceDetails?.utmSource, doc.sourceDetails?.utmMedium, doc.sourceDetails?.utmCampaign].filter(Boolean).join(" / ")],
                ["Device", doc.sourceDetails?.device],
                ["CRM lead", doc.lead ? `${doc.leadIsNew ? "New lead" : "Existing lead updated"}${doc.lead.status ? ` · ${doc.lead.status}` : ""}${doc.lead.assignedToName ? ` · ${doc.lead.assignedToName}` : " · unassigned"}` : "Not created"],
              ]}
            />
            <QuestionnaireCard q={doc} />
            <section>
              <h4 className="mb-2 text-sm font-bold text-slate-800">Suggested universities ({doc.recommendations?.length || 0})</h4>
              {doc.recommendations?.length ? (
                <ol className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
                  {doc.recommendations.map((r, i) => (
                    <li key={r.slug || i} className="flex flex-wrap items-center gap-2 px-3 py-2">
                      <span className="w-5 text-xs text-slate-400">{i + 1}.</span>
                      <Link href={`/university/${r.slug}`} target="_blank" className="font-medium text-slate-800 hover:text-primary hover:underline">{r.name}</Link>
                      <span className="text-xs text-slate-500">{inr(r.fee)}</span>
                      <Badge tone={r.withinBudget ? "green" : "amber"}>{r.withinBudget ? "Within budget" : "Above budget"}</Badge>
                      {r.eligibility && <span className="w-full pl-7 text-xs text-red-600">{r.eligibility}</span>}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-slate-500">No university offers this course yet — counsellor follow-up needed.</p>
              )}
            </section>
          </div>
        </Modal>
      )}
    </div>
  );
}

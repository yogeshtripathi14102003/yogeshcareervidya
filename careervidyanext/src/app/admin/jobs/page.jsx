"use client";
// Admin · Job posts (careers page): search, add/edit in a form popup, delete.
import { useMemo, useState } from "react";
import { Briefcase, Pencil, Plus, Trash2 } from "lucide-react";
import {
  ActionButton, DataPanel, DataTable, FilterBar, PageHeader, RefreshButton, RowAction, StatCard, TablePagination,
  fmtDate, matches, paginate, useTableState,
} from "@/components/dashboard";
import { useApiMutation, useApiQuery } from "@/hooks";
import { jobService } from "@/services";
import Addjob from "../components/addjob";

const KEY = ["admin", "jobs"];

export default function JobPostPage() {
  const tb = useTableState({ pageSize: 20 });
  const [form, setForm] = useState(null); // null = closed, {} = new, job = edit

  const q = useApiQuery(KEY, () => jobService.list({ limit: 100 }));
  const all = useMemo(() => q.data || [], [q.data]);
  const filtered = useMemo(() => all.filter((j) => matches(j, tb.debouncedSearch, ["title", "description", "location", "salaryRange"])), [all, tb.debouncedSearch]);
  const view = paginate(filtered, tb);

  const opts = { invalidate: [KEY] };
  const create = useApiMutation((data) => jobService.create(data), { ...opts, success: "Job added" });
  const update = useApiMutation(({ id, data }) => jobService.update(id, data), { ...opts, success: "Job updated" });
  const remove = useApiMutation((id) => jobService.remove(id), { ...opts, success: "Job deleted" });

  const columns = [
    { key: "title", label: "Title", primary: true, render: (j) => <span className="font-semibold text-slate-900">{j.title}</span> },
    { key: "description", label: "Description", render: (j) => <p className="line-clamp-2 max-w-md text-xs text-slate-600">{j.description}</p> },
    { key: "salaryRange", label: "Salary", render: (j) => j.salaryRange && <span className="whitespace-nowrap">₹{j.salaryRange}</span> },
    { key: "createdAt", label: "Posted", hideOnMobile: true, render: (j) => <span className="whitespace-nowrap">{fmtDate(j.createdAt)}</span> },
    {
      key: "actions", label: "", align: "right",
      render: (j) => (
        <div className="flex justify-end gap-1">
          <RowAction icon={Pencil} label="Edit" tone="blue" onClick={() => setForm(j)} />
          <RowAction icon={Trash2} label="Delete" tone="red" onClick={() => window.confirm("Delete this job post?") && remove.mutate(j.jobId)} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Job posts"
        subtitle="Openings shown on the careers page."
        actions={<ActionButton icon={Plus} variant="primary" onClick={() => setForm({})}>Add job</ActionButton>}
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Briefcase} label="Open positions" value={all.length} loading={q.isPending} />
      </div>
      <DataPanel title="All job posts" count={filtered.length} actions={<RefreshButton query={q} />}>
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search title or description…" dirty={tb.dirty} onClear={tb.reset} />
        <DataTable
          columns={columns}
          rows={view.rows}
          rowKey="jobId"
          numbered
          offset={view.offset}
          pending={q.isPending}
          fetching={q.isFetching}
          error={q.isError}
          onRetry={q.refetch}
          emptyMessage={tb.dirty ? "No job posts match your search" : "No job posts yet"}
        />
        <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>

      {form && (
        <Addjob
          initialData={form.jobId ? form : null}
          onAdd={(data) => create.mutate(data)}
          onEdit={(id, data) => update.mutate({ id, data })}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}

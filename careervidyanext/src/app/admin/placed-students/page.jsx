"use client";
// Admin · Placed students (shown on the website's "Our students" section):
// add form, search, edit popup, delete.
import { useMemo, useState } from "react";
import { Building2, Pencil, Plus, Trash2, Trophy, X } from "lucide-react";
import {
  ActionButton, DataPanel, DataTable, FilterBar, PageHeader, RefreshButton, RowAction, StatCard, TablePagination,
  matches, paginate, useTableState,
} from "@/components/dashboard";
import { useApiMutation, useApiQuery } from "@/hooks";
import { ourStudentService } from "@/services";
import Addplacedstudent from "../components/Addplacedstudent";
import EditPlacedStudent from "../components/EditPlcedStudent";

const KEY = ["admin", "placed-students"];

export default function OurStudentsPage() {
  const tb = useTableState({ pageSize: 20 });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);

  const q = useApiQuery(KEY, () => ourStudentService.list());
  const all = useMemo(() => q.data || [], [q.data]);
  const filtered = useMemo(() => all.filter((s) => matches(s, tb.debouncedSearch, ["name", "company"])), [all, tb.debouncedSearch]);
  const view = paginate(filtered, tb);
  const companies = new Set(all.map((s) => (s.company || "").trim().toLowerCase()).filter(Boolean)).size;

  const remove = useApiMutation((id) => ourStudentService.remove(id), { success: "Student deleted", invalidate: [KEY] });

  const columns = [
    {
      key: "name", label: "Student", primary: true,
      render: (s) => (
        <div className="flex min-w-0 items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.image ? <img src={s.image} alt="" className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover" /> : <span className="h-10 w-10 shrink-0 rounded-full bg-slate-100" />}
          <span className="truncate font-semibold text-slate-900">{s.name}</span>
        </div>
      ),
    },
    {
      key: "company", label: "Company",
      render: (s) => (
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.companyLogo && <img src={s.companyLogo} alt="" className="h-8 w-8 shrink-0 object-contain" />}
          <span>{s.company}</span>
        </div>
      ),
    },
    {
      key: "actions", label: "", align: "right",
      render: (s) => (
        <div className="flex justify-end gap-1">
          <RowAction icon={Pencil} label="Edit" tone="blue" onClick={() => setEditing(s)} />
          <RowAction icon={Trash2} label="Delete" tone="red" onClick={() => window.confirm(`Delete ${s.name || "this student"}?`) && remove.mutate(s._id)} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Placed students"
        subtitle="Success stories shown on the website."
        actions={
          <ActionButton icon={adding ? X : Plus} variant={adding ? "outline" : "primary"} onClick={() => setAdding((v) => !v)}>
            {adding ? "Close form" : "Add student"}
          </ActionButton>
        }
      />

      {adding && (
        <div className="cv-card p-4">
          <Addplacedstudent onStudentAdded={() => q.refetch()} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Trophy} label="Placed students" value={all.length} tone="green" loading={q.isPending} />
        <StatCard icon={Building2} label="Companies" value={companies} tone="violet" loading={q.isPending} />
      </div>

      <DataPanel title="All placed students" count={filtered.length} actions={<RefreshButton query={q} />}>
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search name or company…" dirty={tb.dirty} onClear={tb.reset} />
        <DataTable
          columns={columns}
          rows={view.rows}
          numbered
          offset={view.offset}
          pending={q.isPending}
          fetching={q.isFetching}
          error={q.isError}
          onRetry={q.refetch}
          emptyMessage={tb.dirty ? "No students match your search" : "No placed students yet"}
        />
        <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>

      {editing && (
        <EditPlacedStudent
          student={editing}
          onStudentUpdated={() => {
            setEditing(null);
            q.refetch();
          }}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  );
}

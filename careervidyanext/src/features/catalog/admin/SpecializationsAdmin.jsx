"use client";
// Specializations list: filter by course / status, open the editor, view, delete.
import Link from "next/link";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { ActionButton, Badge, DataPanel, DataTable, FilterBar, FilterSelect, RowAction, TablePagination, fmtDate, useTableState } from "@/components/dashboard";
import { useApiMutation, useApiQuery } from "@/hooks";
import { catalogService } from "@/services";

const KEY = ["admin", "catalog", "specializations"];

export default function SpecializationsAdmin() {
  const tb = useTableState({ pageSize: 25, filters: { course: "", status: "" } });
  const pickers = useApiQuery(["admin", "catalog", "pickers"], () => catalogService.admin.pickers());
  const courses = pickers.data?.courses || [];
  const courseSlug = Object.fromEntries(courses.map((c) => [c._id, c.slug]));
  const params = { page: tb.page, limit: tb.pageSize, ...(tb.debouncedSearch && { q: tb.debouncedSearch }), ...(tb.filters.course && { course: tb.filters.course }), ...(tb.filters.status && { status: tb.filters.status }) };
  const q = useApiQuery([...KEY, params], () => catalogService.admin.specializations(params), { placeholderData: (p) => p });
  const rows = q.data?.data || [];
  const total = q.data?.pagination?.total ?? 0;
  const remove = useApiMutation((id) => catalogService.admin.removeSpecialization(id), { success: "Specialization deleted", invalidate: [KEY, ["admin", "catalog", "report"]] });

  const cols = [
    {
      key: "name", label: "Specialization", primary: true, render: (s) => (
        <Link href={`/admin/catalog/specialization?id=${s._id}`} className="font-semibold text-slate-900 hover:text-[var(--cv-primary)]">{s.name}</Link>
      ),
    },
    { key: "course", label: "Course", render: (s) => s.course?.name || "—" },
    { key: "universities", label: "Universities", render: (s) => (s.universities ? s.universities : <Badge tone="amber">none ticked</Badge>) },
    { key: "status", label: "Status", render: (s) => <Badge tone={s.status === "draft" ? "slate" : "green"}>{s.status === "draft" ? "Draft" : "Live"}</Badge> },
    { key: "updatedAt", label: "Updated", render: (s) => fmtDate(s.updatedAt) },
    {
      key: "actions", label: "", className: "text-right", render: (s) => (
        <div className="flex justify-end gap-1">
          <Link href={`/admin/catalog/specialization?id=${s._id}`} aria-label="Edit" title="Edit" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Pencil size={15} /></Link>
          {s.status !== "draft" && (s.course?.slug || courseSlug[s.course?._id]) && (
            <a href={`/course/${s.course?.slug || courseSlug[s.course?._id]}/${s.slug}`} target="_blank" rel="noreferrer" aria-label="View page" title="View page" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><ExternalLink size={15} /></a>
          )}
          <RowAction icon={Trash2} label="Delete" tone="red" onClick={() => window.confirm(`Delete “${s.name}”? Its page goes away and it is removed from every university.`) && remove.mutate(s._id)} />
        </div>
      ),
    },
  ];

  return (
    <DataPanel
      title="Specializations"
      count={total}
      subtitle="Each one has its own page: /course/<course>/<specialization>"
      actions={<Link href="/admin/catalog/specialization?id=new"><ActionButton icon={Plus} variant="primary">New specialization</ActionButton></Link>}
    >
      <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search specializations…" dirty={tb.dirty} onClear={tb.reset}>
        <FilterSelect label="Course" value={tb.filters.course} onChange={(v) => tb.setFilter("course", v)} options={courses.map((c) => ({ value: c._id, label: c.name }))} allLabel="All courses" />
        <FilterSelect label="Status" value={tb.filters.status} onChange={(v) => tb.setFilter("status", v)} options={[{ value: "published", label: "Live" }, { value: "draft", label: "Draft" }]} allLabel="Any status" />
      </FilterBar>
      <DataTable columns={cols} rows={rows} pending={q.isPending} fetching={q.isFetching} error={q.isError} onRetry={q.refetch} numbered offset={(tb.page - 1) * tb.pageSize} emptyMessage="No specializations match" />
      <TablePagination page={tb.page} pageSize={tb.pageSize} total={total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
    </DataPanel>
  );
}

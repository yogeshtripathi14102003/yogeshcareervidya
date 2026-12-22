"use client";
// Admin · Universities: search, edit in a popup, delete.
import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import {
  DataPanel, DataTable, FilterBar, PageHeader, RefreshButton, RowAction, StatCard, TablePagination,
  matches, paginate, useTableState,
} from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import { useApiMutation, useApiQuery } from "@/hooks";
import { universityService } from "@/services";
import EditUniversityPage from "../components/Edituniversity";

const KEY = ["admin", "universities"];
const imageOf = (img) => {
  const url = img?.url || img;
  return typeof url === "string" && url.startsWith("http") ? url : null;
};

export default function GetUniversityData() {
  const tb = useTableState({ pageSize: 20 });
  const [editing, setEditing] = useState(null);

  const q = useApiQuery(KEY, () => universityService.list().then((r) => (Array.isArray(r) ? r : r?.data || [])));
  const all = useMemo(() => q.data || [], [q.data]);
  const filtered = useMemo(() => all.filter((u) => matches(u, tb.debouncedSearch, ["name", "slug"])), [all, tb.debouncedSearch]);
  const view = paginate(filtered, tb);
  const courseCount = all.reduce((n, u) => n + (u.courses?.length || 0), 0);

  const remove = useApiMutation((id) => universityService.remove(id), { success: "University deleted", invalidate: [KEY] });

  const columns = [
    {
      key: "name", label: "University", primary: true,
      render: (u) => {
        const img = imageOf(u.universityImage);
        return (
          <div className="flex min-w-0 items-center gap-3">
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img} alt="" className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover" />
            ) : (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-400"><GraduationCap size={18} /></span>
            )}
            <span className="truncate font-semibold text-slate-900">{u.name}</span>
          </div>
        );
      },
    },
    { key: "approvals", label: "Approvals", render: (u) => u.approvals?.length || 0 },
    { key: "recognition", label: "Recognition", hideOnMobile: true, render: (u) => <span className="line-clamp-1 max-w-[14rem]">{u.recognition?.recognitionHeading || "—"}</span> },
    { key: "admission", label: "Admission", hideOnMobile: true, render: (u) => <span className="line-clamp-1 max-w-[14rem]">{u.admission?.admissionHeading || "—"}</span> },
    { key: "courses", label: "Courses", render: (u) => u.courses?.length || 0 },
    {
      key: "actions", label: "", align: "right",
      render: (u) => (
        <div className="flex justify-end gap-1">
          <RowAction icon={Pencil} label="Edit" tone="blue" onClick={() => setEditing(u)} />
          <RowAction icon={Trash2} label="Delete" tone="red" disabled={remove.isPending} onClick={() => window.confirm(`Delete ${u.name || "this university"}?`) && remove.mutate(u._id)} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Universities"
        subtitle="Universities listed on the website."
        actions={
          <Link href="/admin/add-university" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-white hover:opacity-90">
            <Plus size={15} /> Add university
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={GraduationCap} label="Universities" value={all.length} loading={q.isPending} />
        <StatCard icon={BookOpen} label="Courses listed" value={courseCount} tone="violet" loading={q.isPending} />
      </div>
      <DataPanel title="All universities" count={filtered.length} actions={<RefreshButton query={q} />}>
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search university…" dirty={tb.dirty} onClear={tb.reset} />
        <DataTable
          columns={columns}
          rows={view.rows}
          numbered
          offset={view.offset}
          pending={q.isPending}
          fetching={q.isFetching}
          error={q.isError}
          onRetry={q.refetch}
          emptyMessage={tb.dirty ? "No universities match your search" : "No universities yet"}
        />
        <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>

      {editing && (
        <Modal open onClose={() => (setEditing(null), q.refetch())} title={`Edit · ${editing.name || "University"}`} size="xl">
          <EditUniversityPage params={{ id: editing._id }} />
        </Modal>
      )}
    </div>
  );
}

"use client";
// Link blog posts to courses / universities / specializations / domains.
// Linked posts show under "Related articles" on those pages and link back to them.
import { useMemo, useState } from "react";
import { Link2 } from "lucide-react";
import { ActionButton, Badge, DataPanel, DataTable, FilterBar, RowAction, TablePagination, matches, paginate, useTableState } from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import { useApiMutation, useApiQuery } from "@/hooks";
import { blogService, catalogService } from "@/services";
import { Lines } from "./fields.jsx";
import MultiPick from "./MultiPick.jsx";

const KEY = ["admin", "catalog", "blogs"];
const ids = (list) => (list || []).map((x) => String(x?._id || x));

function LinkForm({ blog, pickers, onClose }) {
  const r = blog.related || {};
  const [f, setF] = useState({ courses: ids(r.courses), universities: ids(r.universities), specializations: ids(r.specializations), domains: ids(r.domains), tags: blog.tags || [] });
  const set = (p) => setF((s) => ({ ...s, ...p }));
  const opt = (list, hint) => (list || []).map((x) => ({ value: String(x._id), label: x.name, hint: hint?.(x) }));
  const save = useApiMutation(
    () => catalogService.admin.saveBlogLinks(blog._id, { ...f, tags: f.tags.map((t) => t.trim()).filter(Boolean) }),
    { success: "Links saved — the post now shows on those pages", invalidate: [KEY, ["admin", "catalog", "report"]], onSuccess: onClose }
  );
  return (
    <Modal open onClose={onClose} title={`Links: ${blog.title}`} size="xl"
      footer={<div className="flex justify-end gap-2"><ActionButton onClick={onClose}>Cancel</ActionButton><ActionButton variant="primary" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Saving…" : "Save links"}</ActionButton></div>}>
      <div className="space-y-4">
        <MultiPick label="Courses" options={opt(pickers.courses)} value={f.courses} onChange={(v) => set({ courses: v })} />
        <MultiPick label="Universities" options={opt(pickers.universities)} value={f.universities} onChange={(v) => set({ universities: v })} />
        <MultiPick label="Specializations" options={opt(pickers.specializations, (s) => s.courseName)} value={f.specializations} onChange={(v) => set({ specializations: v })} />
        <MultiPick label="Domains" options={opt(pickers.domains)} value={f.domains} onChange={(v) => set({ domains: v })} />
        <Lines label="Tags (search words)" value={f.tags} onChange={(v) => set({ tags: v })} rows={3} hint="One per line — helps search find this post" />
      </div>
    </Modal>
  );
}

export default function BlogLinksAdmin() {
  const tb = useTableState({ pageSize: 20 });
  const [editing, setEditing] = useState(null);
  const pickers = useApiQuery(["admin", "catalog", "pickers"], () => catalogService.admin.pickers());
  const q = useApiQuery(KEY, () => blogService.list().then((r) => r?.data || []));
  const all = useMemo(() => q.data || [], [q.data]);
  const filtered = useMemo(() => all.filter((b) => matches(b, tb.debouncedSearch, ["title", "category"])), [all, tb.debouncedSearch]);
  const view = paginate(filtered, tb);
  const n = (b) => ["courses", "universities", "specializations", "domains"].reduce((s, k) => s + (b.related?.[k]?.length || 0), 0);

  const cols = [
    { key: "title", label: "Post", primary: true, render: (b) => <span className="line-clamp-2 font-semibold text-slate-900">{b.title}</span> },
    { key: "category", label: "Category", render: (b) => <span className="line-clamp-1 text-xs text-slate-500">{b.category}</span> },
    { key: "links", label: "Linked to", render: (b) => (n(b) ? <Badge tone="green">{n(b)} page{n(b) > 1 ? "s" : ""}</Badge> : <Badge tone="amber">not linked</Badge>) },
    { key: "actions", label: "", className: "text-right", render: (b) => <RowAction icon={Link2} label="Edit links" onClick={() => setEditing(b)} /> },
  ];

  return (
    <DataPanel title="Blog links" count={all.length} subtitle="Connect posts to the courses, universities and specializations they are about">
      <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search posts…" dirty={tb.dirty} onClear={tb.reset} />
      <DataTable columns={cols} rows={view.rows} pending={q.isPending} error={q.isError} onRetry={q.refetch} onRowClick={setEditing} numbered offset={(tb.page - 1) * tb.pageSize} />
      <TablePagination page={tb.page} pageSize={tb.pageSize} total={filtered.length} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      {editing && pickers.data && <LinkForm blog={editing} pickers={pickers.data} onClose={() => setEditing(null)} />}
    </DataPanel>
  );
}

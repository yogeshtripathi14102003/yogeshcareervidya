"use client";
// Admin · Blog list. Edit opens the full editor (/admin/add-blog?edit=<id>), which
// loads the whole post: content, FAQs, author, SEO and images.
import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import {
  DataPanel, DataTable, FilterBar, FilterSelect, PageHeader, RefreshButton, RowAction, TablePagination, fmtDate, paginate, useTableState,
} from "@/components/dashboard";
import api from "@/lib/api";
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { useApiMutation, useApiQuery } from "@/hooks";

const KEY = ["admin", "blogs"];

export default function BlogListPage() {
  const router = useRouter();
  const tb = useTableState({ pageSize: 20, filters: { category: "" } });
  const q = useApiQuery(KEY, () => api.get(ENDPOINTS.blog.root).then((r) => r.data?.data || []));
  const remove = useApiMutation((id) => api.delete(ENDPOINTS.blog.byId(id)), { success: "Blog deleted", invalidate: [KEY] });

  const categories = useMemo(
    () => [...new Set((q.data || []).map((b) => b.category).filter(Boolean))].sort().map((c) => ({ value: c, label: c })),
    [q.data]
  );

  const list = useMemo(() => {
    const s = tb.debouncedSearch.trim().toLowerCase();
    return (q.data || []).filter(
      (b) => (!s || String(b.title || "").toLowerCase().includes(s)) && (!tb.filters.category || b.category === tb.filters.category)
    );
  }, [q.data, tb.debouncedSearch, tb.filters.category]);
  const view = paginate(list, tb);

  const edit = (b) => router.push(`/admin/add-blog?edit=${b._id}`);

  const columns = [
    {
      key: "title", label: "Title", primary: true,
      render: (b) => (
        <div className="flex min-w-0 items-center gap-3">
          {b.image?.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.image.url} alt="" className="h-10 w-16 shrink-0 rounded-md border border-slate-100 object-cover" />
          ) : (
            <span className="h-10 w-16 shrink-0 rounded-md bg-slate-100" />
          )}
          <span className="line-clamp-2 font-semibold text-slate-900">{b.title}</span>
        </div>
      ),
    },
    { key: "category", label: "Category", render: (b) => <span className="whitespace-nowrap text-slate-600">{b.category || "—"}</span> },
    { key: "author", label: "Author", render: (b) => <span className="whitespace-nowrap">{b.author?.name || "—"}</span> },
    { key: "reads", label: "Reads", align: "right", render: (b) => b.reads || 0 },
    { key: "updatedAt", label: "Updated", render: (b) => <span className="whitespace-nowrap">{fmtDate(b.updatedAt || b.createdAt)}</span> },
    {
      key: "actions", label: "", align: "right",
      render: (b) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          {b.slug && (
            <a href={`/blog/${b.slug}`} target="_blank" rel="noreferrer" title="View live" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100">
              <ExternalLink size={15} />
            </a>
          )}
          <RowAction icon={Pencil} label="Edit" onClick={() => edit(b)} />
          <RowAction icon={Trash2} label="Delete" tone="red" onClick={() => window.confirm(`Delete "${b.title}"?`) && remove.mutate(b._id)} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Blogs"
        subtitle="All posts. Click one to edit everything in it."
        actions={
          <Link href="/admin/add-blog" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90">
            <Plus size={14} /> New blog
          </Link>
        }
      />
      <DataPanel title="Posts" count={list.length} actions={<RefreshButton query={q} />}>
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search title…" dirty={tb.dirty} onClear={tb.reset}>
          <FilterSelect label="Category" value={tb.filters.category} onChange={(v) => tb.setFilter("category", v)} options={categories} allLabel="All categories" />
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
          onRowClick={edit}
          emptyMessage={tb.dirty ? "No blogs match" : "No blogs yet"}
        />
        <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>
    </div>
  );
}

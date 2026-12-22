"use client";
// Admin · Website banners: search, live/expired filter, delete.
import { useMemo } from "react";
import Link from "next/link";
import { CheckCircle2, Image as ImageIcon, Plus, Trash2, XCircle } from "lucide-react";
import {
  Badge, DataPanel, DataTable, FilterBar, FilterSelect, PageHeader, RefreshButton, RowAction, StatCard, TablePagination,
  fmtDate, matches, paginate, useTableState,
} from "@/components/dashboard";
import { useApiMutation, useApiQuery } from "@/hooks";
import { bannerService } from "@/services";

const KEY = ["admin", "banners"];
const isLive = (b) => !b.endDate || new Date(b.endDate) >= new Date();

export default function BannersPage() {
  const tb = useTableState({ pageSize: 10, filters: { state: "" } });
  const q = useApiQuery(KEY, () => bannerService.list());
  const all = useMemo(() => q.data || [], [q.data]);
  const filtered = useMemo(
    () =>
      all.filter(
        (b) =>
          matches(b, tb.debouncedSearch, ["title", "position", "linkUrl", "promotionId"]) &&
          (!tb.filters.state || (tb.filters.state === "live") === isLive(b))
      ),
    [all, tb.debouncedSearch, tb.filters]
  );
  const view = paginate(filtered, tb);
  const live = all.filter(isLive).length;

  const remove = useApiMutation((id) => bannerService.remove(id), { success: "Banner deleted", invalidate: [KEY] });

  const thumb = (url, cls, label) =>
    url ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt={label} title={label} className={`${cls} rounded-md border border-slate-200 object-cover`} />
    ) : (
      <span title={`No ${label.toLowerCase()} image`} className={`${cls} grid place-items-center rounded-md border border-dashed border-slate-200 text-slate-300`}><ImageIcon size={14} /></span>
    );

  const columns = [
    {
      key: "images", label: "Images",
      render: (b) => (
        <div className="flex items-center gap-2">
          {thumb(b.desktopImage?.url, "h-12 w-24", "Desktop")}
          {thumb(b.mobileImage?.url, "h-12 w-8", "Mobile")}
        </div>
      ),
    },
    { key: "title", label: "Title", primary: true, render: (b) => <span className="font-semibold text-slate-900">{b.title || "—"}</span> },
    { key: "position", label: "Position", render: (b) => b.position && <Badge tone="slate">{b.position}</Badge> },
    { key: "linkUrl", label: "Link", hideOnMobile: true, render: (b) => b.linkUrl && <span className="block max-w-[12rem] truncate text-xs text-slate-500" title={b.linkUrl}>{b.linkUrl}</span> },
    { key: "promotionId", label: "Promotion", hideOnMobile: true },
    { key: "dates", label: "Runs", render: (b) => <span className="whitespace-nowrap text-xs">{fmtDate(b.startDate)} → {b.endDate ? fmtDate(b.endDate) : "no end"}</span> },
    { key: "status", label: "Status", render: (b) => (isLive(b) ? <Badge tone="green">Live</Badge> : <Badge tone="red">Expired</Badge>) },
    {
      key: "actions", label: "", align: "right",
      render: (b) => <RowAction icon={Trash2} label="Delete" tone="red" onClick={() => window.confirm("Delete this banner?") && remove.mutate(b._id)} />,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Banners"
        subtitle="Promotional banners shown across the website."
        actions={
          <Link href="/admin/add-banner" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-white hover:opacity-90">
            <Plus size={15} /> Add banner
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard icon={ImageIcon} label="All banners" value={all.length} loading={q.isPending} onClick={() => tb.setFilter("state", "")} active={!tb.filters.state} />
        <StatCard icon={CheckCircle2} label="Live" value={live} tone="green" loading={q.isPending} onClick={() => tb.setFilter("state", "live")} active={tb.filters.state === "live"} />
        <StatCard icon={XCircle} label="Expired" value={all.length - live} tone="red" loading={q.isPending} onClick={() => tb.setFilter("state", "expired")} active={tb.filters.state === "expired"} />
      </div>
      <DataPanel title="All banners" count={filtered.length} actions={<RefreshButton query={q} />}>
        <FilterBar search={tb.search} onSearch={tb.setSearch} searchPlaceholder="Search title, position, link, promotion…" dirty={tb.dirty} onClear={tb.reset}>
          <FilterSelect label="Status" value={tb.filters.state} onChange={(v) => tb.setFilter("state", v)} options={[{ value: "live", label: "Live" }, { value: "expired", label: "Expired" }]} allLabel="All" />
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
          emptyMessage={tb.dirty ? "No banners match these filters" : "No banners yet"}
        />
        <TablePagination page={view.page} pageSize={tb.pageSize} total={view.total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
      </DataPanel>
    </div>
  );
}

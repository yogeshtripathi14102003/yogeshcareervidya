"use client";
// One way to show lists on every dashboard (admin, counsellor, student):
//
//   const tb = useTableState({ pageSize: 20, filters: { status: "" } });
//   const q = useApiQuery(["x", tb.queryKey], () => api.list(tb.params));      // server paging
//   // …or for a list already in memory: const view = paginate(filtered, tb);
//
//   <DataPanel title="Leads" actions={…}>
//     <FilterBar search={tb.search} onSearch={tb.setSearch} onClear={tb.reset} dirty={tb.dirty}>
//       <FilterSelect label="Status" value={tb.filters.status} onChange={(v) => tb.setFilter("status", v)} options={STATUSES} />
//       <DateRange from={tb.filters.from} to={tb.filters.to} onChange={tb.setFilter} />
//     </FilterBar>
//     <DataTable columns={COLUMNS} rows={rows} pending={q.isPending} fetching={q.isFetching} error={q.isError} onRetry={q.refetch} />
//     <TablePagination page={tb.page} pageSize={tb.pageSize} total={total} onPage={tb.setPage} onPageSize={tb.setPageSize} />
//   </DataPanel>
//
// columns: [{ key, label, render?: (row, index) => node, align?: "left"|"center"|"right",
//             className?, hideOnMobile?, primary? (bold title of the mobile card) }]
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, ChevronLeft, ChevronRight, Inbox, RefreshCw, Search, X } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";
import { useDebounce } from "@/hooks/useDebounce.js";

export const PAGE_SIZES = [10, 20, 50, 100];

/* ───────────────────────── state ───────────────────────── */

/** Page, page size, search (debounced) and filters; any change goes back to page 1. */
export function useTableState({ pageSize: initialSize = 20, filters: initialFilters = {}, searchDelay = 400 } = {}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeRaw] = useState(initialSize);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const debouncedSearch = useDebounce(search.trim(), searchDelay);

  useEffect(() => setPage(1), [debouncedSearch, filters, pageSize]);

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const reset = () => {
    setSearch("");
    setFilters(initialFilters);
  };
  const dirty = !!search.trim() || Object.keys(filters).some((k) => (filters[k] ?? "") !== (initialFilters[k] ?? ""));
  // Ready-made query params for list APIs (empty values left out).
  const params = useMemo(() => {
    const p = { page, limit: pageSize, search: debouncedSearch || undefined };
    for (const [k, v] of Object.entries(filters)) if (v !== "" && v != null) p[k] = v;
    return p;
  }, [page, pageSize, debouncedSearch, filters]);

  return {
    page, setPage, pageSize, setPageSize: (n) => setPageSizeRaw(Number(n) || initialSize),
    search, setSearch, debouncedSearch, filters, setFilter, setFilters, reset, dirty, params,
    queryKey: params,
  };
}

/** Client-side paging for a list already in memory. */
export function paginate(list = [], { page = 1, pageSize = 20 } = {}) {
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * pageSize;
  return { rows: list.slice(start, start + pageSize), total, totalPages, page: current, offset: start };
}

/** Text match over several fields of a row (case-insensitive). */
export const matches = (row, q, fields) => {
  if (!q) return true;
  const s = q.toLowerCase();
  return fields.some((f) => String((typeof f === "function" ? f(row) : row?.[f]) ?? "").toLowerCase().includes(s));
};

/** createdAt (or any date field) inside a YYYY-MM-DD from/to range, IST calendar days. */
export const inDateRange = (value, from, to) => {
  if (!from && !to) return true;
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return false;
  if (from && d < new Date(`${from}T00:00:00+05:30`)) return false;
  if (to && d > new Date(`${to}T23:59:59.999+05:30`)) return false;
  return true;
};

/* ───────────────────────── layout ───────────────────────── */

/** Card that holds a filter bar, a table and its pagination. */
export function DataPanel({ title, subtitle, count, actions, children, className = "" }) {
  const t = useT();
  return (
    <section className={`cv-card overflow-hidden ${className}`}>
      {(title || actions) && (
        <div className="flex flex-col gap-3 border-b border-[var(--dash-border)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            {title && (
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                {t(title)}
                {count != null && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">{count}</span>}
              </h3>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{t(subtitle)}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/* ───────────────────────── filters ───────────────────────── */

const control = "h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700 outline-none transition focus:border-[var(--cv-primary)] focus:ring-2 focus:ring-[var(--cv-primary-light)]";

/** Search box + filter controls + "Clear" in one responsive row. */
export function FilterBar({ search, onSearch, searchPlaceholder = "Search…", dirty = false, onClear, children, end }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-2 border-b border-[var(--dash-border)] bg-slate-50/60 px-4 py-3 lg:flex-row lg:items-center">
      {onSearch && (
        <label className="relative w-full lg:max-w-xs">
          <span className="sr-only">{t("Search")}</span>
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => onSearch(e.target.value)} placeholder={t(searchPlaceholder)} className={`${control} w-full pl-9 pr-8`} />
          {search && (
            <button type="button" onClick={() => onSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600" aria-label={t("Clear search")}>
              <X size={14} />
            </button>
          )}
        </label>
      )}
      <div className="flex flex-1 flex-wrap items-center gap-2">
        {children}
        {dirty && onClear && (
          <button type="button" onClick={onClear} className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700">
            <X size={13} /> {t("Clear")}
          </button>
        )}
      </div>
      {end && <div className="flex flex-wrap items-center gap-2">{end}</div>}
    </div>
  );
}

/** options: ["A", "B"] or [{ value, label }] */
/** allLabel={null} = no "All" option (a choice is required). */
export function FilterSelect({ label, value, onChange, options = [], allLabel }) {
  const t = useT();
  return (
    <label className="flex min-w-[8rem] flex-1 items-center sm:flex-none">
      <span className="sr-only">{t(label)}</span>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={`${control} w-full pr-7 sm:min-w-[9rem]`}>
        {allLabel !== null && <option value="">{t(allLabel || `All ${label.toLowerCase()}`)}</option>}
        {options.map((o) => {
          const v = typeof o === "object" ? o.value : o;
          const l = typeof o === "object" ? o.label : o;
          return (
            <option key={v} value={v}>
              {t(l)}
            </option>
          );
        })}
      </select>
    </label>
  );
}

/** From / to date inputs. onChange(key, value) with keys fromKey / toKey. */
export function DateRange({ from, to, onChange, fromKey = "from", toKey = "to" }) {
  const t = useT();
  return (
    <div className="flex w-full items-center gap-1.5 sm:w-auto">
      <CalendarDays size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
      <input type="date" value={from || ""} max={to || undefined} onChange={(e) => onChange(fromKey, e.target.value)} className={`${control} min-w-0 flex-1 sm:flex-none`} aria-label={t("From date")} />
      <span className="shrink-0 text-xs text-slate-400">{t("to")}</span>
      <input type="date" value={to || ""} min={from || undefined} onChange={(e) => onChange(toKey, e.target.value)} className={`${control} min-w-0 flex-1 sm:flex-none`} aria-label={t("To date")} />
    </div>
  );
}

/* ───────────────────────── table ───────────────────────── */

const alignCls = { left: "text-left", center: "text-center", right: "text-right" };

function CellValue({ col, row, index }) {
  const v = col.render ? col.render(row, index) : row?.[col.key];
  return v === undefined || v === null || v === "" ? <span className="text-slate-300">—</span> : v;
}

/**
 * pending: nothing loaded yet (skeleton rows) · fetching: refreshing (dim) ·
 * error: failed (retry) · rows empty after loading: empty message.
 */
export function DataTable({ columns, rows = [], rowKey = "_id", pending = false, fetching = false, error = false, onRetry, emptyMessage = "No records found", onRowClick, offset = 0, numbered = false, skeletonRows = 6, selection }) {
  const t = useT();
  const keyOf = (r, i) => (typeof rowKey === "function" ? rowKey(r) : r?.[rowKey]) ?? i;
  // selection: { selected: string[], onChange(ids) } adds a checkbox column (select all = this page).
  const sel = selection ? new Set(selection.selected) : null;
  const pageIds = rows.map((r, i) => String(keyOf(r, i)));
  const allOn = !!sel && pageIds.length > 0 && pageIds.every((id) => sel.has(id));
  const toggle = (id) => selection.onChange(sel.has(id) ? selection.selected.filter((x) => x !== id) : [...selection.selected, id]);
  const toggleAll = () => selection.onChange(allOn ? selection.selected.filter((x) => !pageIds.includes(x)) : [...new Set([...selection.selected, ...pageIds])]);
  const box = (checked, onChange, label) => (
    <input type="checkbox" checked={checked} onChange={onChange} onClick={(e) => e.stopPropagation()} aria-label={label} className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[var(--cv-primary)]" />
  );
  const cols = [
    ...(selection ? [{ key: "__sel", label: box(allOn, toggleAll, t("Select all on this page")), className: "w-10", render: (r, i) => box(sel.has(String(keyOf(r, i))), () => toggle(String(keyOf(r, i))), t("Select row")) }] : []),
    ...(numbered ? [{ key: "__n", label: "#", className: "w-10 text-slate-400", render: (_r, i) => offset + i + 1 }] : []),
    ...columns,
  ];

  if (error && !rows.length) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
        <AlertTriangle className="text-rose-500" size={26} />
        <p className="text-sm font-semibold text-slate-700">{t("Could not load data")}</p>
        {onRetry && (
          <button onClick={() => onRetry()} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
            <RefreshCw size={13} /> {t("Try again")}
          </button>
        )}
      </div>
    );
  }

  if (!pending && !rows.length) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
          <Inbox size={22} />
        </span>
        <p className="text-sm font-semibold text-slate-600">{t(emptyMessage)}</p>
      </div>
    );
  }

  return (
    <div className={`relative transition-opacity ${fetching && !pending ? "opacity-60" : ""}`} aria-busy={pending || fetching}>
      {/* Desktop / tablet: table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="cv-table w-full text-sm">
          <thead className="sticky top-0 z-[1] bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
            <tr>
              {cols.map((c) => (
                <th key={c.key} scope="col" className={`whitespace-nowrap px-4 py-2.5 font-semibold ${alignCls[c.align] || "text-left"} ${c.className || ""}`}>
                  {typeof c.label === "string" ? t(c.label) : c.label || ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pending
              ? Array.from({ length: skeletonRows }, (_, i) => (
                  <tr key={i} aria-hidden="true">
                    {cols.map((c) => (
                      <td key={c.key} className="px-4 py-3">
                        <div className="cv-skeleton h-4 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((r, i) => (
                  <tr key={keyOf(r, i)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={`transition-colors hover:bg-slate-50/80 ${onRowClick ? "cursor-pointer" : ""}`}>
                    {cols.map((c) => (
                      <td key={c.key} className={`px-4 py-2.5 align-middle text-slate-700 ${alignCls[c.align] || ""} ${c.className || ""}`}>
                        <CellValue col={c} row={r} index={i} />
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {/* Phone: one card per row */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {pending
          ? Array.from({ length: Math.min(skeletonRows, 4) }, (_, i) => (
              <li key={i} className="space-y-2 px-4 py-3" aria-hidden="true">
                <div className="cv-skeleton h-4 w-2/3" />
                <div className="cv-skeleton h-3 w-1/2" />
              </li>
            ))
          : rows.map((r, i) => {
              const primary = columns.find((c) => c.primary) || columns[0];
              const rest = columns.filter((c) => c !== primary && !c.hideOnMobile);
              return (
                <li key={keyOf(r, i)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={`px-4 py-3 ${onRowClick ? "cursor-pointer active:bg-slate-50" : ""}`}>
                  <div className="mb-1.5 flex items-start justify-between gap-2 text-sm font-semibold text-slate-900">
                    {selection && <span className="pt-0.5">{box(sel.has(String(keyOf(r, i))), () => toggle(String(keyOf(r, i))), t("Select row"))}</span>}
                    <div className="min-w-0 flex-1">
                      <CellValue col={primary} row={r} index={i} />
                    </div>
                    {numbered && <span className="text-xs text-slate-400">#{offset + i + 1}</span>}
                  </div>
                  <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 text-xs">
                    {rest.map((c) => (
                      <div key={c.key} className="contents">
                        {c.label ? <dt className="text-slate-400">{t(c.label)}</dt> : <dt />}
                        <dd className="min-w-0 break-words text-slate-700">
                          <CellValue col={c} row={r} index={i} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              );
            })}
      </ul>
    </div>
  );
}

/* ───────────────────────── pagination ───────────────────────── */

function pageList(page, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "…", total];
  if (page >= total - 3) return [1, "…", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "…", page - 1, page, page + 1, "…", total];
}

/** "Showing 21–40 of 312" · page size · numbered pages. Hidden when there is nothing to page. */
export function TablePagination({ page, pageSize, total, onPage, onPageSize, pageSizes = PAGE_SIZES }) {
  const t = useT();
  if (!total) return null;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const cur = Math.min(page, totalPages);
  const from = (cur - 1) * pageSize + 1;
  const to = Math.min(cur * pageSize, total);
  const go = (p) => p >= 1 && p <= totalPages && p !== cur && onPage(p);
  const btn = "grid h-8 min-w-8 place-items-center rounded-lg border px-2 text-xs font-semibold transition";

  return (
    <nav aria-label={t("Pagination")} className="flex flex-col items-center justify-between gap-3 border-t border-[var(--dash-border)] px-4 py-3 text-xs text-slate-500 sm:flex-row">
      <div className="flex items-center gap-3">
        <span>
          {t("Showing")} <b className="text-slate-700">{from}–{to}</b> {t("of")} <b className="text-slate-700">{total}</b>
        </span>
        {onPageSize && (
          <label className="flex items-center gap-1.5">
            <span className="hidden sm:inline">{t("Rows")}</span>
            <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} className="h-8 rounded-lg border border-slate-200 bg-white px-1.5 text-xs">
              {pageSizes.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => go(cur - 1)} disabled={cur <= 1} className={`${btn} border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40`} aria-label={t("Previous page")}>
            <ChevronLeft size={15} />
          </button>
          {pageList(cur, totalPages).map((p, i) =>
            p === "…" ? (
              <span key={`e${i}`} className="px-1 text-slate-400">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => go(p)}
                aria-current={p === cur ? "page" : undefined}
                className={`${btn} ${p === cur ? "border-[var(--cv-primary)] bg-[var(--cv-primary)] text-white" : "hidden border-slate-200 bg-white text-slate-600 hover:bg-slate-50 sm:grid"}`}
              >
                {p}
              </button>
            )
          )}
          <button type="button" onClick={() => go(cur + 1)} disabled={cur >= totalPages} className={`${btn} border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40`} aria-label={t("Next page")}>
            <ChevronRight size={15} />
          </button>
        </div>
      )}
    </nav>
  );
}

/* ───────────────────────── small cell helpers ───────────────────────── */

const BADGE_TONES = {
  green: "border-emerald-200 bg-emerald-50 text-emerald-700",
  amber: "border-amber-200 bg-amber-50 text-amber-700",
  red: "border-rose-200 bg-rose-50 text-rose-700",
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  violet: "border-violet-200 bg-violet-50 text-violet-700",
  slate: "border-slate-200 bg-slate-50 text-slate-600",
};

/** Status pill used inside tables. */
export function Badge({ tone = "slate", children }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${BADGE_TONES[tone] || BADGE_TONES.slate}`}>{children}</span>;
}

/** Small icon button for row actions (view / edit / delete). */
export function RowAction({ icon: Icon, label, onClick, tone = "slate", disabled }) {
  const tones = { slate: "text-slate-500 hover:bg-slate-100 hover:text-slate-800", blue: "text-blue-600 hover:bg-blue-50", red: "text-rose-600 hover:bg-rose-50", green: "text-emerald-600 hover:bg-emerald-50" };
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      className={`grid h-8 w-8 place-items-center rounded-lg transition disabled:opacity-40 ${tones[tone] || tones.slate}`}
    >
      <Icon size={15} />
    </button>
  );
}

/** "12 Jan 2026" / "12 Jan 2026, 4:05 pm" in IST. */
export const fmtDate = (v, withTime = false) => {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}) });
};

/** Label / value grid for "details" popups. fields: [[label, value, wide?]] */
export function DetailGrid({ fields }) {
  const t = useT();
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {fields.map(([label, value, wide]) => (
        <div key={label} className={wide ? "sm:col-span-2" : ""}>
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{t(label)}</dt>
          <dd className="mt-0.5 break-words text-slate-700">{value === 0 ? 0 : value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

const ACTION_VARIANTS = {
  outline: "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
  primary: "bg-primary text-white hover:opacity-90",
  success: "bg-emerald-600 text-white hover:bg-emerald-700",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
};

/** Toolbar button used in DataPanel actions / PageHeader (Refresh, Add, Export…). */
export function ActionButton({ icon: Icon, children, variant = "outline", spin = false, className = "", hideLabelOnMobile = false, ...props }) {
  const t = useT();
  return (
    <button type="button" {...props} className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${ACTION_VARIANTS[variant] || ACTION_VARIANTS.outline} ${className}`}>
      {Icon && <Icon size={15} className={spin ? "animate-spin" : ""} />}
      {children && <span className={hideLabelOnMobile ? "hidden sm:inline" : ""}>{typeof children === "string" ? t(children) : children}</span>}
    </button>
  );
}

/** The standard "Refresh" button for a React Query list. */
export function RefreshButton({ query }) {
  return <ActionButton icon={RefreshCw} spin={!!query?.isFetching} onClick={() => query?.refetch()} hideLabelOnMobile>Refresh</ActionButton>;
}

"use client";
// Small presentational pieces shared by dashboard pages. No data fetching here:
// pages get data from hooks (features/*/use*.js) and pass it in as props.
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";

const TONES = {
  blue: "bg-blue-50 text-blue-600",
  green: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  red: "bg-rose-50 text-rose-600",
  violet: "bg-violet-50 text-violet-600",
  sky: "bg-sky-50 text-sky-600",
  slate: "bg-slate-100 text-slate-600",
};

export function Skeleton({ className = "h-4 w-full" }) {
  return <div className={`cv-skeleton ${className}`} aria-hidden="true" />;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-xl font-bold text-slate-900 md:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = "blue", loading = false, onClick, active = false }) {
  const t = useT();
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      {...(onClick ? { type: "button", onClick, "aria-pressed": active } : {})}
      className={`cv-card cv-stat text-left ${onClick ? "cursor-pointer" : ""} ${active ? "ring-2 ring-primary" : ""}`}
    >
      {Icon && (
        <span className={`cv-stat-icon ${TONES[tone] || TONES.blue}`}>
          <Icon size={19} aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="cv-stat-label truncate">{t(label)}</p>
        {loading ? <Skeleton className="mt-1.5 h-7 w-16" /> : (
          <p className="cv-stat-value truncate" title={typeof value === "string" ? value : undefined}>{value ?? "—"}</p>
        )}
        {hint && !loading && <p className="cv-stat-hint truncate">{hint}</p>}
      </div>
    </Tag>
  );
}

export function EmptyState({ message = "No data yet." }) {
  const t = useT();
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-slate-400">
      <Inbox size={28} aria-hidden="true" />
      <p className="text-sm">{t(message)}</p>
    </div>
  );
}

export function ErrorBlock({ onRetry }) {
  const t = useT();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-slate-500">
      <AlertTriangle size={26} className="text-amber-500" aria-hidden="true" />
      <p className="text-sm">{t("Couldn't load this section.")}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50">
          <RefreshCw size={13} /> {t("Retry")}
        </button>
      )}
    </div>
  );
}

/**
 * Card with a title row. Handles its own loading / error / empty states so
 * pages stay short:  <Panel title="..." query={q} empty={!q.data?.length}>…</Panel>
 */
export function Panel({ title, subtitle, actions, query, empty = false, className = "", bodyClassName = "", children }) {
  const t = useT();
  let body = children;
  if (query?.isPending) body = <Skeleton className="h-56 w-full" />;
  else if (query?.isError) body = <ErrorBlock onRetry={query.refetch} />;
  else if (empty) body = <EmptyState />;

  return (
    <section className={`cv-card ${className}`}>
      {(title || actions) && (
        <div className="cv-panel-head">
          <div className="min-w-0">
            {title && <h3 className="cv-panel-title truncate">{t(title)}</h3>}
            {subtitle && <p className="cv-panel-sub">{t(subtitle)}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={`cv-panel-body ${bodyClassName}`}>{body}</div>
    </section>
  );
}

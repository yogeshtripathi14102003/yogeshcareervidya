"use client";
// "Total + one tile per status" filter row, and the "today's changes" strip.
import { Clock, TrendingUp } from "lucide-react";
import { useT } from "@/context/PreferencesContext.jsx";
import { LEAD_STATUSES } from "../constants.js";
import { STATUS_COLORS, formatIST, statusLabel } from "../lib/leadUtils.js";

const countOf = (stats, s) => stats.find((x) => x._id === s)?.count || 0;

export function LeadStatusTiles({ total, stats, active, onSelect }) {
  const t = useT();
  const tiles = [{ key: "", label: "Total", value: total }, ...LEAD_STATUSES.map((s) => ({ key: s, label: statusLabel(s), value: countOf(stats, s) }))];
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-12">
      {tiles.map(({ key, label, value }) => (
        <button
          key={key || "total"}
          type="button"
          onClick={() => onSelect(key)}
          aria-pressed={active === key}
          className={`cv-card px-2.5 py-2 text-left transition hover:shadow-md ${active === key ? "ring-2 ring-primary" : ""} ${key === "Not Picked" ? "border-l-4 border-l-danger" : "border-l-4 border-l-primary"}`}
        >
          <p className="truncate text-[10px] font-bold uppercase text-slate-400">{t(label)}</p>
          <p className="mt-0.5 text-lg font-black leading-none text-slate-800">{value}</p>
        </button>
      ))}
    </div>
  );
}

export function TodayReport({ todayStats, todayDate }) {
  const t = useT();
  const total = todayStats.reduce((n, s) => n + (s.count || 0), 0);
  return (
    <section className="cv-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[image:var(--cv-grad-navy)] px-4 py-2.5 text-white">
        <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wider !text-white">
          <TrendingUp size={15} /> {t("Today's report: status changes")}
        </p>
        <p className="flex items-center gap-1.5 text-[11px] font-bold !text-white/90">
          <Clock size={11} /> {formatIST(`${todayDate}T00:00:00+05:30`)} ·
          <span className="rounded-full bg-white/20 px-2 py-0.5">{total} {t("updates")}</span>
        </p>
      </div>
      <div className="flex flex-wrap gap-2 p-3">
        {total === 0 ? (
          <p className="px-2 py-1 text-xs font-semibold text-slate-400">{t("No status changes yet today.")}</p>
        ) : (
          LEAD_STATUSES.map((s) => {
            const n = countOf(todayStats, s);
            if (!n) return null;
            return (
              <span key={s} className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[11px] font-bold ${STATUS_COLORS[s]}`}>
                <span className="uppercase tracking-wide">{t(statusLabel(s))}</span>
                <span className="rounded-md bg-white/70 px-1.5 py-0.5 text-xs font-black">{n}</span>
              </span>
            );
          })
        )}
      </div>
    </section>
  );
}

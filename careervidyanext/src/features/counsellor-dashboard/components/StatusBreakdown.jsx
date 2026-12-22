"use client";
// Share of leads per status; click a row to filter the lead list by it.
import { useT } from "@/context/PreferencesContext.jsx";
import { LEAD_STATUSES, pct } from "../constants.js";

export default function StatusBreakdown({ counts, total, active, onSelect }) {
  const t = useT();
  return (
    <ul className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
      {LEAD_STATUSES.map((s) => {
        const n = counts[s] || 0;
        const share = pct(n, total);
        const on = active === s;
        return (
          <li key={s}>
            <button
              type="button"
              onClick={() => onSelect(on ? "" : s)}
              aria-pressed={on}
              className={`w-full rounded-lg p-2.5 text-left transition ${on ? "bg-primary-light ring-1 ring-primary" : "bg-slate-50 hover:bg-slate-100"}`}
            >
              <span className="mb-1.5 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700">{t(s)}</span>
                <span className="text-xs font-semibold text-primary">
                  {n} · {share}%
                </span>
              </span>
              <span className="block h-1.5 w-full rounded-full bg-slate-200">
                <span className="block h-1.5 rounded-full bg-primary" style={{ width: `${share}%` }} />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

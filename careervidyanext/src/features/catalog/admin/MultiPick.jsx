"use client";
// Searchable multi-select with chips: pick courses, universities, specializations…
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { inputCls } from "./fields.jsx";

/** options: [{ value, label, hint? }], value: string[] */
export default function MultiPick({ label, options = [], value = [], onChange, placeholder = "Type to search…", max = 200 }) {
  const [q, setQ] = useState("");
  const chosen = new Set(value.map(String));
  const byValue = useMemo(() => new Map(options.map((o) => [String(o.value), o])), [options]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return options.filter((o) => !chosen.has(String(o.value)) && (!s || `${o.label} ${o.hint || ""}`.toLowerCase().includes(s))).slice(0, 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, options, value]);
  return (
    <div>
      {label && <p className="mb-1 text-xs font-semibold text-slate-700">{label} <span className="font-normal text-slate-400">({value.length})</span></p>}
      {value.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {value.map((v) => (
            <li key={v} className="inline-flex items-center gap-1 rounded-full bg-[var(--cv-primary)]/10 py-0.5 pl-2.5 pr-1 text-xs font-medium text-[var(--cv-primary)]">
              {byValue.get(String(v))?.label || "(removed)"}
              <button type="button" onClick={() => onChange(value.filter((x) => String(x) !== String(v)))} aria-label={`Remove ${byValue.get(String(v))?.label || ""}`} className="rounded-full p-0.5 hover:bg-white"><X size={12} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className={inputCls} disabled={value.length >= max} />
        {q.trim() && (
          <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            {list.length ? list.map((o) => (
              <li key={o.value}>
                <button type="button" onClick={() => (onChange([...value, o.value]), setQ(""))} className="w-full rounded px-2 py-1.5 text-left text-sm hover:bg-slate-50">
                  {o.label} {o.hint && <span className="text-xs text-slate-400">· {o.hint}</span>}
                </button>
              </li>
            )) : <li className="px-2 py-1.5 text-sm text-slate-400">No match</li>}
          </ul>
        )}
      </div>
    </div>
  );
}

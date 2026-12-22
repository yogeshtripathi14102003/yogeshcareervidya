"use client";
// Small form controls for the catalog admin (page builder, specialization editor).
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/api";
import { assetUrl } from "@/lib/api/assets.js";
import { catalogService } from "@/services";

export const inputCls = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[var(--cv-primary)] focus:ring-2 focus:ring-[var(--cv-primary-light)]";

export function Field({ label, hint, error, required, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-semibold text-slate-700">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      {children}
      {error ? <span className="mt-1 block text-xs text-rose-600">{error}</span> : hint ? <span className="mt-1 block text-[11px] text-slate-500">{hint}</span> : null}
    </label>
  );
}

export const Text = ({ label, value, onChange, hint, error, required, className, ...rest }) => (
  <Field label={label} hint={hint} error={error} required={required} className={className}>
    <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={`${inputCls} ${error ? "border-rose-400" : ""}`} {...rest} />
  </Field>
);

export const Area = ({ label, value, onChange, hint, error, required, rows = 3, className, ...rest }) => (
  <Field label={label} hint={hint} error={error} required={required} className={className}>
    <textarea value={value ?? ""} onChange={(e) => onChange(e.target.value)} rows={rows} className={`${inputCls} ${error ? "border-rose-400" : ""}`} {...rest} />
  </Field>
);

export const Pick = ({ label, value, onChange, options, hint, className }) => (
  <Field label={label} hint={hint} className={className}>
    <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </Field>
);

/** One item per line ⇄ array of strings (empty lines are dropped when saving). */
export const Lines = ({ label, value = [], onChange, hint, rows = 5, error }) => (
  <Area label={label} hint={hint || "One per line"} rows={rows} error={error} value={(value || []).join("\n")} onChange={(v) => onChange(v.split("\n"))} />
);

/** Image: paste a link or upload (stored on Cloudinary). */
export function ImageInput({ label, value, onChange, hint }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const upload = async (file) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return toast.error("Image must be under 3 MB");
    setBusy(true);
    try {
      onChange(await catalogService.admin.uploadImage(file));
      toast.success("Image uploaded");
    } catch (err) {
      toast.error(getErrorMessage(err, "Upload failed"));
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };
  const src = assetUrl(value);
  return (
    <Field label={label} hint={hint || "Paste an image link or upload (jpg, png, webp · max 3 MB)"}>
      <div className="flex items-center gap-2">
        {src ? <img src={src} alt="" className="h-10 w-10 shrink-0 rounded-lg border object-cover" /> : <span className="h-10 w-10 shrink-0 rounded-lg border border-dashed" />}
        <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="https://…" className={inputCls} />
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} Upload
        </button>
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => upload(e.target.files?.[0])} />
      </div>
    </Field>
  );
}

/** Repeating group of fields (cards, FAQs, steps…). render(item, set) draws one item. */
export function Repeater({ label, items = [], onChange, blank, render, addLabel = "Add item", max = 50, error }) {
  const set = (i, patch) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-slate-700">{label} <span className="font-normal text-slate-400">({items.length})</span></p>
      {error && <p className="mb-1 text-xs text-rose-600">{error}</p>}
      <ol className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400">#{i + 1}</span>
              <span className="flex gap-1">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"><ArrowUp size={14} /></button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down" className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"><ArrowDown size={14} /></button>
                <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove" className="rounded p-1 text-rose-500 hover:bg-white"><Trash2 size={14} /></button>
              </span>
            </div>
            <div className="space-y-2">{render(it, (patch) => set(i, patch), i)}</div>
          </li>
        ))}
      </ol>
      {items.length < max && (
        <button type="button" onClick={() => onChange([...items, typeof blank === "function" ? blank() : { ...blank }])} className="mt-2 inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-[var(--cv-primary)] hover:text-[var(--cv-primary)]">
          <Plus size={14} /> {addLabel}
        </button>
      )}
    </div>
  );
}

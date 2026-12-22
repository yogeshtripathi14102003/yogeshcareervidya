"use client";
// Page builder: the page as a list of blocks (built-in + custom sections).
// Reorder (drag or arrows), hide/show, add and edit sections — with a live preview
// next to it and a full-screen preview before saving. Value: { sections, layout }.
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Maximize2, Monitor, Pencil, Plus, Smartphone, Trash2, X } from "lucide-react";
import { Section } from "@/features/catalog/components/sections/SectionRenderer.jsx";
import { PAGE_BLOCKS } from "@/features/catalog/blocks.js";
import SectionEditor from "./SectionEditor.jsx";
import { SECTION_TYPES, TYPE_META, cleanSection, newSectionId, sectionErrors } from "./sectionTypes.js";

/** Ordered rows: saved layout first, then any built-in / section not in it yet. */
export function buildItems(kind, { sections = [], layout = [] }) {
  const builtIns = PAGE_BLOCKS[kind] || [];
  const known = new Set([...builtIns.map((b) => b.key), ...sections.map((s) => s.id)]);
  const seen = new Set();
  const items = [];
  for (const l of layout) {
    if (!known.has(l.key) || seen.has(l.key)) continue;
    seen.add(l.key);
    items.push({ key: l.key, visible: l.visible !== false });
  }
  for (const b of builtIns) if (!seen.has(b.key)) items.push({ key: b.key, visible: true });
  for (const s of sections) if (!seen.has(s.id)) items.push({ key: s.id, visible: s.visible !== false });
  return items;
}

/** Ready to save: cleaned sections, full layout, and any problems found. */
export function preparePage(kind, value) {
  const items = buildItems(kind, value);
  const vis = new Map(items.map((i) => [i.key, i.visible]));
  const sections = (value.sections || []).map((s) => cleanSection({ ...s, visible: vis.get(s.id) !== false }));
  const errors = {};
  for (const s of sections) {
    const e = sectionErrors(s);
    if (Object.keys(e).length) errors[s.id] = e;
  }
  return { sections, layout: items.map(({ key, visible }) => ({ key, visible })), errors };
}

function Preview({ kind, items, sections, labelOf, device }) {
  const byId = new Map(sections.map((s) => [s.id, s]));
  return (
    <div className={`mx-auto bg-white ${device === "mobile" ? "max-w-[400px] border-x" : ""}`}>
      {items.filter((i) => i.visible).map((i) =>
        byId.has(i.key) ? (
          <Section key={i.key} section={cleanSection({ ...byId.get(i.key), visible: true })} />
        ) : (
          <div key={i.key} className="mx-auto my-4 w-full max-w-[1400px] px-5 lg:w-[90%]">
            <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm text-slate-400">
              <span className="font-semibold text-slate-500">{labelOf(i.key)}</span> — {kind === "specialization" ? "filled from this specialization's details" : "filled automatically from the saved data"}
            </div>
          </div>
        )
      )}
      {!items.some((i) => i.visible) && <p className="p-10 text-center text-sm text-slate-400">Everything is hidden.</p>}
    </div>
  );
}

export default function PageBuilder({ kind, value, onChange, errors = {} }) {
  const sections = value.sections || [];
  const items = useMemo(() => buildItems(kind, value), [kind, value]);
  const [selected, setSelected] = useState(null);
  const [adding, setAdding] = useState(false);
  const [device, setDevice] = useState("desktop");
  const [full, setFull] = useState(false);
  const [drag, setDrag] = useState(null);
  const [tab, setTab] = useState("edit"); // small screens: edit | preview

  const builtInLabel = Object.fromEntries((PAGE_BLOCKS[kind] || []).map((b) => [b.key, b.label]));
  const byId = new Map(sections.map((s) => [s.id, s]));
  const labelOf = (key) => builtInLabel[key] || byId.get(key)?.title || TYPE_META[byId.get(key)?.type]?.label || key;

  const commit = (nextItems, nextSections = sections) => onChange({ ...value, sections: nextSections, layout: nextItems.map(({ key, visible }) => ({ key, visible })) });
  const move = (from, to) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    commit(next);
  };
  const toggle = (key) => commit(items.map((i) => (i.key === key ? { ...i, visible: !i.visible } : i)));
  const add = (type) => {
    const meta = TYPE_META[type];
    const id = newSectionId(meta.label, new Set(items.map((i) => i.key)));
    const s = { id, type, title: "", subtitle: "", navLabel: "", visible: true, data: meta.blank() };
    // New section goes after the selected block, or at the end.
    const at = selected ? items.findIndex((i) => i.key === selected) + 1 : items.length;
    const next = [...items];
    next.splice(at, 0, { key: id, visible: true });
    commit(next, [...sections, s]);
    setSelected(id);
    setAdding(false);
  };
  const remove = (id) => {
    if (!window.confirm("Delete this section? (It is removed when you save.)")) return;
    commit(items.filter((i) => i.key !== id), sections.filter((s) => s.id !== id));
    if (selected === id) setSelected(null);
  };
  const updateSection = (s) => onChange({ ...value, sections: sections.map((x) => (x.id === s.id ? s : x)), layout: items.map(({ key, visible }) => ({ key, visible })) });

  const current = selected && byId.get(selected);
  const errorCount = Object.keys(errors).length;

  const list = (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-slate-900">Page blocks <span className="font-normal text-slate-400">({items.length})</span></p>
        <button type="button" onClick={() => setAdding((v) => !v)} className="inline-flex items-center gap-1 rounded-lg bg-[var(--cv-primary)] px-3 py-1.5 text-xs font-bold text-white hover:opacity-90">
          <Plus size={14} /> Add section
        </button>
      </div>
      {errorCount > 0 && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorCount} section{errorCount > 1 ? "s need" : " needs"} fixing before saving (marked red).</p>}
      {adding && (
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
          {SECTION_TYPES.map(({ type, label, icon: Icon, hint }) => (
            <button key={type} type="button" onClick={() => add(type)} className="flex items-start gap-2 rounded-lg bg-white p-2 text-left hover:ring-2 hover:ring-[var(--cv-primary)]">
              <Icon size={16} className="mt-0.5 shrink-0 text-[var(--cv-primary)]" />
              <span><span className="block text-xs font-semibold text-slate-900">{label}</span><span className="block text-[11px] text-slate-500">{hint}</span></span>
            </button>
          ))}
          <p className="col-span-2 px-1 text-[11px] text-slate-500">{selected ? `Adds after “${labelOf(selected)}”.` : "Adds at the end. Select a block first to add after it."}</p>
        </div>
      )}
      <ol className="space-y-1.5" aria-label="Page blocks in order">
        {items.map((it, idx) => {
          const custom = byId.get(it.key);
          const bad = custom && errors[it.key];
          const Icon = custom ? TYPE_META[custom.type]?.icon : null;
          return (
            <li
              key={it.key}
              draggable
              onDragStart={() => setDrag(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => (move(drag, idx), setDrag(null))}
              className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-sm ${selected === it.key ? "border-[var(--cv-primary)] bg-[var(--cv-primary)]/5" : bad ? "border-rose-300 bg-rose-50" : "border-slate-200 bg-white"} ${it.visible ? "" : "opacity-50"}`}
            >
              <GripVertical size={14} className="shrink-0 cursor-grab text-slate-300" aria-hidden="true" />
              <button type="button" onClick={() => setSelected(selected === it.key ? null : it.key)} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
                {Icon ? <Icon size={14} className="shrink-0 text-[var(--cv-primary)]" /> : <span className="h-3.5 w-3.5 shrink-0 rounded bg-slate-200" title="Built-in block" />}
                <span className="truncate font-medium text-slate-800">{labelOf(it.key)}</span>
                <span className={`shrink-0 rounded px-1 text-[10px] font-semibold uppercase ${custom ? "bg-[var(--cv-primary)]/10 text-[var(--cv-primary)]" : "bg-slate-100 text-slate-500"}`}>{custom ? TYPE_META[custom.type]?.label : "built-in"}</span>
              </button>
              <button type="button" onClick={() => move(idx, idx - 1)} disabled={idx === 0} aria-label={`Move ${labelOf(it.key)} up`} className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowUp size={14} /></button>
              <button type="button" onClick={() => move(idx, idx + 1)} disabled={idx === items.length - 1} aria-label={`Move ${labelOf(it.key)} down`} className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowDown size={14} /></button>
              <button type="button" onClick={() => toggle(it.key)} aria-label={it.visible ? `Hide ${labelOf(it.key)}` : `Show ${labelOf(it.key)}`} title={it.visible ? "Hide" : "Show"} className="rounded p-1 text-slate-500 hover:bg-slate-100">{it.visible ? <Eye size={14} /> : <EyeOff size={14} />}</button>
              {custom && <button type="button" onClick={() => setSelected(it.key)} aria-label={`Edit ${labelOf(it.key)}`} className="rounded p-1 text-slate-500 hover:bg-slate-100"><Pencil size={14} /></button>}
              {custom && <button type="button" onClick={() => remove(it.key)} aria-label={`Delete ${labelOf(it.key)}`} className="rounded p-1 text-rose-500 hover:bg-rose-50"><Trash2 size={14} /></button>}
            </li>
          );
        })}
      </ol>
      {current ? (
        <div className="rounded-2xl border border-[var(--cv-primary)]/40 bg-white p-4 shadow-sm">
          <div className="mb-2 flex justify-end"><button type="button" onClick={() => setSelected(null)} className="text-xs text-slate-500 hover:underline">Close editor</button></div>
          <SectionEditor section={current} onChange={updateSection} errors={errors[current.id] || {}} />
        </div>
      ) : selected ? (
        <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">“{labelOf(selected)}” is a built-in block: its content comes from the main form. You can move or hide it here.</p>
      ) : null}
    </div>
  );

  const previewBar = (
    <div className="mb-2 flex items-center justify-between">
      <p className="text-sm font-bold text-slate-900">Live preview <span className="font-normal text-slate-400">(not saved yet)</span></p>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => setDevice("desktop")} aria-pressed={device === "desktop"} aria-label="Desktop width" className={`rounded p-1.5 ${device === "desktop" ? "bg-slate-200" : "hover:bg-slate-100"}`}><Monitor size={15} /></button>
        <button type="button" onClick={() => setDevice("mobile")} aria-pressed={device === "mobile"} aria-label="Phone width" className={`rounded p-1.5 ${device === "mobile" ? "bg-slate-200" : "hover:bg-slate-100"}`}><Smartphone size={15} /></button>
        <button type="button" onClick={() => setFull(true)} className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold hover:bg-slate-50"><Maximize2 size={13} /> Full screen</button>
      </div>
    </div>
  );

  return (
    <div>
      <div role="tablist" className="mb-3 flex gap-1 xl:hidden">
        {["edit", "preview"].map((k) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${tab === k ? "bg-[var(--cv-primary)] text-white" : "bg-slate-100 text-slate-600"}`}>{k === "edit" ? "Edit" : "Preview"}</button>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(380px,460px)_1fr]">
        <div className={tab === "edit" ? "" : "hidden xl:block"}>{list}</div>
        <div className={tab === "preview" ? "" : "hidden xl:block"}>
          <div className="sticky top-20">
            {previewBar}
            <div className="max-h-[calc(100vh-9rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-slate-100 p-2">
              <Preview kind={kind} items={items} sections={sections} labelOf={labelOf} device={device} />
            </div>
          </div>
        </div>
      </div>

      {full && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-white" role="dialog" aria-modal="true" aria-label="Full screen preview">
          <div className="flex items-center justify-between border-b px-4 py-2">
            <p className="text-sm font-bold">Preview — this is how the page will look after saving</p>
            <button type="button" onClick={() => setFull(false)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"><X size={15} /> Close preview</button>
          </div>
          <div className="flex-1 overflow-y-auto bg-slate-50/50 py-4">
            <Preview kind={kind} items={items} sections={sections} labelOf={labelOf} device={device} />
          </div>
        </div>
      )}
    </div>
  );
}

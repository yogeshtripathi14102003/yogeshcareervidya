"use client";
// Edit one page-builder section: common fields (title, subtitle, menu label) +
// the fields of its type.
import dynamic from "next/dynamic";
import { Trash2 } from "lucide-react";
import { Area, Field, ImageInput, Lines, Pick, Repeater, Text } from "./fields.jsx";
import { TYPE_META } from "./sectionTypes.js";

// Quill editor (browser only) — the same one used in the course / blog forms.
const RichText = dynamic(() => import("@/app/admin/components/RichTextField.jsx"), { ssr: false, loading: () => <div className="h-32 animate-pulse rounded-lg bg-slate-100" /> });

function TableEditor({ data, set, errors }) {
  const cols = data.columns || [];
  const rows = data.rows || [];
  const setCell = (r, c, v) => set({ rows: rows.map((row, i) => (i === r ? cols.map((_, j) => (j === c ? v : row[j] || "")) : row)) });
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-700">Table</p>
        <span className="flex gap-1">
          <button type="button" disabled={cols.length >= 8} onClick={() => set({ columns: [...cols, `Column ${cols.length + 1}`], rows: rows.map((r) => [...r, ""]) })} className="rounded border px-2 py-1 text-[11px] font-semibold hover:bg-slate-50 disabled:opacity-40">+ Column</button>
          <button type="button" onClick={() => set({ rows: [...rows, cols.map(() => "")] })} className="rounded border px-2 py-1 text-[11px] font-semibold hover:bg-slate-50">+ Row</button>
        </span>
      </div>
      {(errors.columns || errors.rows) && <p className="text-xs text-rose-600">{errors.columns || errors.rows}</p>}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-xs">
          <thead>
            <tr>
              {cols.map((c, j) => (
                <th key={j} className="border-b bg-slate-50 p-1">
                  <div className="flex items-center gap-1">
                    <input value={c} onChange={(e) => set({ columns: cols.map((x, k) => (k === j ? e.target.value : x)) })} aria-label={`Column ${j + 1} name`} className="w-full min-w-[90px] rounded border border-slate-200 px-1.5 py-1 font-semibold" />
                    {cols.length > 1 && <button type="button" onClick={() => set({ columns: cols.filter((_, k) => k !== j), rows: rows.map((r) => r.filter((_, k) => k !== j)) })} aria-label="Remove column" className="text-rose-500"><Trash2 size={12} /></button>}
                  </div>
                </th>
              ))}
              <th className="w-6 border-b bg-slate-50" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {cols.map((_, j) => <td key={j} className="border-b p-1"><input value={r[j] || ""} onChange={(e) => setCell(i, j, e.target.value)} aria-label={`Row ${i + 1}, ${cols[j]}`} className="w-full min-w-[90px] rounded border border-slate-200 px-1.5 py-1" /></td>)}
                <td className="border-b p-1"><button type="button" onClick={() => set({ rows: rows.filter((_, k) => k !== i) })} aria-label="Remove row" className="text-rose-500"><Trash2 size={12} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function SectionEditor({ section, onChange, errors = {} }) {
  const d = section.data || {};
  const set = (patch) => onChange({ ...section, data: { ...d, ...patch } });
  const top = (patch) => onChange({ ...section, ...patch });
  const meta = TYPE_META[section.type];
  const err = (k) => errors[k];

  return (
    <div className="space-y-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--cv-primary)]">{meta?.label} section</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Text label="Heading" value={section.title} onChange={(v) => top({ title: v })} placeholder="e.g. Why choose this course" error={err("title")} />
        <Text label="Menu label (optional)" value={section.navLabel} onChange={(v) => top({ navLabel: v })} placeholder="Short name for the page menu" maxLength={30} />
      </div>
      {section.type !== "cta" && <Text label="Sub-heading (optional)" value={section.subtitle} onChange={(v) => top({ subtitle: v })} />}

      {section.type === "richText" && (
        <Field label="Text" error={err("html")}>
          <RichText value={d.html || ""} onChange={(v) => set({ html: v })} minHeight="180px" />
        </Field>
      )}

      {section.type === "list" && (
        <>
          <Lines label="Points" value={d.items} onChange={(v) => set({ items: v })} error={err("items")} rows={6} />
          <Pick label="Style" value={d.style || "check"} onChange={(v) => set({ style: v })} options={[{ value: "check", label: "Ticks ✓" }, { value: "bullet", label: "Bullets •" }, { value: "number", label: "Numbers 1." }]} />
        </>
      )}

      {section.type === "cards" && (
        <>
          <Pick label="Cards per row (desktop)" value={String(d.columns || 3)} onChange={(v) => set({ columns: Number(v) })} options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: String(n) }))} />
          <Repeater label="Cards" items={d.items} onChange={(items) => set({ items })} blank={{ title: "", text: "", image: "", link: "" }} addLabel="Add card" max={30} error={err("items")}
            render={(c, setC, i) => (
              <>
                <Text label="Title" value={c.title} onChange={(v) => setC({ title: v })} />
                <Area label="Text" value={c.text} onChange={(v) => setC({ text: v })} rows={2} />
                <ImageInput label="Image (optional)" value={c.image} onChange={(v) => setC({ image: v })} />
                <Text label="Link (optional)" value={c.link} onChange={(v) => setC({ link: v })} placeholder="/course/online-mba-1 or https://…" error={err(`items.${i}.link`)} />
              </>
            )}
          />
        </>
      )}

      {section.type === "table" && <TableEditor data={d} set={set} errors={errors} />}

      {section.type === "faq" && (
        <Repeater label="Questions" items={d.items} onChange={(items) => set({ items })} blank={{ q: "", a: "" }} addLabel="Add question" error={err("items")}
          render={(f, setF, i) => (
            <>
              <Text label="Question" value={f.q} onChange={(v) => setF({ q: v })} error={err(`items.${i}.q`)} />
              <Area label="Answer" value={f.a} onChange={(v) => setF({ a: v })} rows={3} />
            </>
          )}
        />
      )}

      {section.type === "steps" && (
        <Repeater label="Steps" items={d.items} onChange={(items) => set({ items })} blank={{ title: "", text: "" }} addLabel="Add step" max={20} error={err("items")}
          render={(s, setS) => (
            <>
              <Text label="Step title" value={s.title} onChange={(v) => setS({ title: v })} />
              <Area label="Details" value={s.text} onChange={(v) => setS({ text: v })} rows={2} />
            </>
          )}
        />
      )}

      {section.type === "stats" && (
        <Repeater label="Numbers" items={d.items} onChange={(items) => set({ items })} blank={{ value: "", label: "" }} addLabel="Add number" max={12} error={err("items")}
          render={(s, setS) => (
            <div className="grid grid-cols-2 gap-2">
              <Text label="Value" value={s.value} onChange={(v) => setS({ value: v })} placeholder="95%" maxLength={40} />
              <Text label="Label" value={s.label} onChange={(v) => setS({ label: v })} placeholder="Placement rate" maxLength={80} />
            </div>
          )}
        />
      )}

      {section.type === "imageText" && (
        <>
          <ImageInput label="Image" value={d.image} onChange={(v) => set({ image: v })} />
          <Pick label="Image position" value={d.imagePosition || "left"} onChange={(v) => set({ imagePosition: v })} options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }]} />
          <Field label="Text" error={err("html")}>
            <RichText value={d.html || ""} onChange={(v) => set({ html: v })} minHeight="140px" />
          </Field>
        </>
      )}

      {section.type === "video" && <Text label="Video link" value={d.url} onChange={(v) => set({ url: v })} placeholder="https://www.youtube.com/watch?v=…" error={err("url")} />}

      {section.type === "cta" && (
        <>
          <Text label="Banner heading" value={d.heading} onChange={(v) => set({ heading: v })} required error={err("heading")} maxLength={150} />
          <Text label="Text (optional)" value={d.text} onChange={(v) => set({ text: v })} maxLength={400} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Pick label="Button does" value={d.action || "counselling"} onChange={(v) => set({ action: v })} options={[{ value: "counselling", label: "Open free counselling" }, { value: "apply", label: "Open sign-up / apply form" }, { value: "link", label: "Go to a link" }]} />
            <Text label="Button label (optional)" value={d.buttonLabel} onChange={(v) => set({ buttonLabel: v })} maxLength={40} />
          </div>
          {d.action === "link" && <Text label="Button link" value={d.link} onChange={(v) => set({ link: v })} placeholder="/coupons" error={err("link")} />}
        </>
      )}
    </div>
  );
}


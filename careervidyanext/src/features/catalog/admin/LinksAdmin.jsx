"use client";
// University ↔ course links (offerings): fees, duration, mode, specializations per pair.
// Saving one updates the course page, the university page, search, filters and compare.
import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ActionButton, Badge, DataPanel, DataTable, RowAction } from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import { useApiMutation, useApiQuery } from "@/hooks";
import { catalogService } from "@/services";
import { Text, Area, inputCls } from "./fields.jsx";
import MultiPick from "./MultiPick.jsx";

const PICK = ["admin", "catalog", "pickers"];

function OfferingForm({ initial, pickers, fixed, onClose }) {
  const [f, setF] = useState(() => ({
    university: initial.university?._id || initial.university || "",
    course: initial.course?._id || initial.course || "",
    specializations: (initial.specializations || []).map((s) => s._id || s),
    fees: { total: initial.fees?.total || "", perSemester: initial.fees?.perSemester || "", registration: initial.fees?.registration || "", emiFrom: initial.fees?.emiFrom || "" },
    duration: initial.duration || "", mode: initial.mode || "Online", eligibility: initial.eligibility || "", details: initial.details || "",
    applyLink: initial.applyLink || "", brochureLink: initial.brochureLink || "",
    displayOrder: initial.displayOrder || 0, isTopRated: !!initial.isTopRated, badgeText: initial.badgeText || "", isActive: initial.isActive !== false,
  }));
  const set = (p) => setF((s) => ({ ...s, ...p }));
  const specOptions = useMemo(() => (pickers.specializations || []).filter((s) => String(s.course) === String(f.course)).map((s) => ({ value: s._id, label: s.name })), [pickers, f.course]);
  const save = useApiMutation(
    () => catalogService.admin.saveOffering({ ...f, displayOrder: Number(f.displayOrder) || 0, fees: { ...f.fees } }),
    { success: "Saved — course and university pages updated", invalidate: [["admin", "catalog", "offerings"], ["admin", "catalog", "report"]], onSuccess: onClose }
  );
  const isNew = !initial._id;
  return (
    <Modal open onClose={onClose} title={isNew ? "Link a university and a course" : "Edit link"} size="xl"
      footer={<div className="flex justify-end gap-2"><ActionButton onClick={onClose}>Cancel</ActionButton><ActionButton variant="primary" disabled={!f.university || !f.course || save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Saving…" : "Save"}</ActionButton></div>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-700">University *</span>
          <select value={f.university} onChange={(e) => set({ university: e.target.value })} disabled={!isNew || fixed === "university"} className={inputCls}>
            <option value="">Select…</option>
            {(pickers.universities || []).map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-700">Course *</span>
          <select value={f.course} onChange={(e) => set({ course: e.target.value, specializations: [] })} disabled={!isNew || fixed === "course"} className={inputCls}>
            <option value="">Select…</option>
            {(pickers.courses || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </label>
        <Text label="Total fees (as shown)" value={f.fees.total} onChange={(v) => set({ fees: { ...f.fees, total: v } })} placeholder="₹1,50,000 or ₹1.2 – ₹1.8 L" hint="Used for fee filters and sorting too" />
        <Text label="Per semester" value={f.fees.perSemester} onChange={(v) => set({ fees: { ...f.fees, perSemester: v } })} placeholder="₹37,500" />
        <Text label="Registration fee" value={f.fees.registration} onChange={(v) => set({ fees: { ...f.fees, registration: v } })} />
        <Text label="EMI from" value={f.fees.emiFrom} onChange={(v) => set({ fees: { ...f.fees, emiFrom: v } })} placeholder="₹5,000/month" />
        <Text label="Duration" value={f.duration} onChange={(v) => set({ duration: v })} placeholder="2 years" />
        <Text label="Mode" value={f.mode} onChange={(v) => set({ mode: v })} placeholder="Online" />
        <Area label="Eligibility" className="sm:col-span-2" value={f.eligibility} onChange={(v) => set({ eligibility: v })} rows={2} />
        <div className="sm:col-span-2">
          <MultiPick label="Specializations taught here" options={specOptions} value={f.specializations} onChange={(v) => set({ specializations: v })} placeholder={f.course ? "Type a specialization…" : "Choose the course first"} />
        </div>
        <Text label="Apply link (optional)" value={f.applyLink} onChange={(v) => set({ applyLink: v })} placeholder="https://…" />
        <Text label="Brochure link (optional)" value={f.brochureLink} onChange={(v) => set({ brochureLink: v })} placeholder="https://…" />
        <Text label="Badge (optional)" value={f.badgeText} onChange={(v) => set({ badgeText: v })} placeholder="Best value" maxLength={40} />
        <Text label="Order on course page" type="number" value={f.displayOrder} onChange={(v) => set({ displayOrder: v })} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isTopRated} onChange={(e) => set({ isTopRated: e.target.checked })} className="h-4 w-4 accent-[var(--cv-primary)]" /> Top rated</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={(e) => set({ isActive: e.target.checked })} className="h-4 w-4 accent-[var(--cv-primary)]" /> Show on the website</label>
      </div>
    </Modal>
  );
}

export default function LinksAdmin() {
  const [by, setBy] = useState("course");
  const [id, setId] = useState("");
  const [editing, setEditing] = useState(null);
  const pickers = useApiQuery(PICK, () => catalogService.admin.pickers());
  const p = pickers.data || {};
  const list = by === "course" ? p.courses || [] : p.universities || [];
  const params = id ? { [by]: id } : null;
  const q = useApiQuery(["admin", "catalog", "offerings", params], () => catalogService.admin.offerings(params), { enabled: !!id });
  const rows = q.data || [];
  const remove = useApiMutation((oid) => catalogService.admin.removeOffering(oid), { success: "Link removed", invalidate: [["admin", "catalog", "offerings"], ["admin", "catalog", "report"]] });

  const other = by === "course" ? "university" : "course";
  const cols = [
    { key: "other", label: other === "university" ? "University" : "Course", primary: true, render: (o) => <span className="font-semibold text-slate-900">{o[other]?.name || "—"}</span> },
    { key: "fees", label: "Total fees", render: (o) => o.fees?.total || <Badge tone="amber">not set</Badge> },
    { key: "duration", label: "Duration", render: (o) => o.duration || "—" },
    { key: "specs", label: "Specializations", render: (o) => (o.specializations?.length ? o.specializations.length : <span className="text-slate-400">0</span>) },
    { key: "status", label: "Status", render: (o) => <Badge tone={o.isActive === false ? "slate" : "green"}>{o.isActive === false ? "Hidden" : "Live"}</Badge> },
    {
      key: "actions", label: "", className: "text-right", render: (o) => (
        <div className="flex justify-end gap-1">
          <RowAction icon={Pencil} label="Edit" onClick={() => setEditing(o)} />
          <RowAction icon={Trash2} label="Remove link" tone="red" onClick={() => window.confirm(`Remove ${o.university?.name} ↔ ${o.course?.name}? Both pages stop showing it.`) && remove.mutate(o._id)} />
        </div>
      ),
    },
  ];

  return (
    <DataPanel
      title="University ↔ course links"
      count={id ? rows.length : undefined}
      subtitle="One place for fees, duration and specializations of every university + course pair"
      actions={id && <ActionButton icon={Plus} variant="primary" onClick={() => setEditing({ [by]: id })}>{by === "course" ? "Add university" : "Add course"}</ActionButton>}
    >
      <div className="flex flex-col gap-2 border-b border-[var(--dash-border)] bg-slate-50/60 px-4 py-3 sm:flex-row">
        <select value={by} onChange={(e) => (setBy(e.target.value), setId(""))} aria-label="Show links by" className={`${inputCls} sm:max-w-[180px]`}>
          <option value="course">By course</option>
          <option value="university">By university</option>
        </select>
        <select value={id} onChange={(e) => setId(e.target.value)} aria-label={by === "course" ? "Course" : "University"} className={`${inputCls} sm:max-w-md`}>
          <option value="">{by === "course" ? "Choose a course…" : "Choose a university…"}</option>
          {list.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
        </select>
      </div>
      {id ? (
        <DataTable columns={cols} rows={rows} pending={q.isPending} fetching={q.isFetching} error={q.isError} onRetry={q.refetch} numbered emptyMessage="Nothing linked yet — use “Add” above" />
      ) : (
        <p className="px-4 py-10 text-center text-sm text-slate-500">Choose a {by} to see and edit its links.</p>
      )}
      {editing && <OfferingForm initial={editing} pickers={p} fixed={by} onClose={() => setEditing(null)} />}
    </DataPanel>
  );
}

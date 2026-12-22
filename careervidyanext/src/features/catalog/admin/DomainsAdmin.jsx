"use client";
// Domains (study areas) + which domain each course belongs to.
import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { DataPanel, DataTable, Badge, RowAction, ActionButton } from "@/components/dashboard";
import Modal from "@/components/ui/Modal.jsx";
import { useApiMutation, useApiQuery } from "@/hooks";
import { catalogService } from "@/services";
import { Area, Lines, Text, inputCls } from "./fields.jsx";

const KEY = ["admin", "catalog", "domains"];
const PICK = ["admin", "catalog", "pickers"];
const toSlug = (s) => String(s || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const EMPTY = { name: "", slug: "", shortName: "", description: "", keywords: [], order: 0, isActive: true };

function DomainForm({ initial, onClose }) {
  const [f, setF] = useState({ ...EMPTY, ...initial });
  const [slugTouched, setSlugTouched] = useState(!!initial?._id);
  const set = (patch) => setF((s) => ({ ...s, ...patch }));
  const save = useApiMutation(
    () => {
      const body = { name: f.name.trim(), slug: f.slug, shortName: f.shortName, description: f.description, keywords: (f.keywords || []).map((k) => k.trim()).filter(Boolean), order: Number(f.order) || 0, isActive: !!f.isActive };
      return catalogService.admin.saveDomain(initial?._id, body);
    },
    { success: "Domain saved", invalidate: [KEY, PICK, ["catalog", "domains"]], onSuccess: onClose }
  );
  const bad = f.name.trim().length < 2 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug);
  return (
    <Modal open onClose={onClose} title={initial?._id ? "Edit domain" : "New domain"} size="lg"
      footer={<div className="flex justify-end gap-2"><ActionButton onClick={onClose}>Cancel</ActionButton><ActionButton variant="primary" disabled={bad || save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Saving…" : "Save"}</ActionButton></div>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Text label="Name" required value={f.name} onChange={(v) => set({ name: v, ...(!slugTouched && { slug: toSlug(v) }) })} placeholder="Management" />
        <Text label="URL (slug)" required value={f.slug} onChange={(v) => (setSlugTouched(true), set({ slug: toSlug(v) }))} hint={`/explore/${f.slug || "…"}`} />
        <Text label="Short name" value={f.shortName} onChange={(v) => set({ shortName: v })} placeholder="MBA / BBA" />
        <Text label="Menu order" type="number" value={f.order} onChange={(v) => set({ order: v })} />
        <Area label="Description (shown on the domain page)" className="sm:col-span-2" value={f.description} onChange={(v) => set({ description: v })} rows={3} maxLength={600} />
        <div className="sm:col-span-2"><Lines label="Extra search words" hint="One per line — e.g. business, finance, hr" value={f.keywords} onChange={(v) => set({ keywords: v })} rows={3} /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f.isActive} onChange={(e) => set({ isActive: e.target.checked })} className="h-4 w-4 accent-[var(--cv-primary)]" /> Show on the website</label>
      </div>
    </Modal>
  );
}

export default function DomainsAdmin() {
  const [editing, setEditing] = useState(null);
  const domains = useApiQuery(KEY, () => catalogService.admin.domains());
  const pickers = useApiQuery(PICK, () => catalogService.admin.pickers());
  const courses = useMemo(() => pickers.data?.courses || [], [pickers.data]);
  const count = useMemo(() => courses.reduce((m, c) => ((m[c.domain] = (m[c.domain] || 0) + 1), m), {}), [courses]);

  const remove = useApiMutation((id) => catalogService.admin.removeDomain(id), { success: "Domain deleted", invalidate: [KEY, PICK] });
  const setDomain = useApiMutation(({ id, domain }) => catalogService.admin.setCourseDomain(id, domain), { success: "Course domain saved", invalidate: [PICK, ["admin", "catalog", "report"]] });

  const cols = [
    { key: "name", label: "Domain", primary: true, render: (d) => <span className="font-semibold text-slate-900">{d.name}</span> },
    { key: "slug", label: "Page", render: (d) => <a href={`/explore/${d.slug}`} target="_blank" rel="noreferrer" className="text-xs text-[var(--cv-primary)] hover:underline">/explore/{d.slug}</a> },
    { key: "courses", label: "Courses", render: (d) => count[d._id] || 0 },
    { key: "order", label: "Order", render: (d) => d.order },
    { key: "isActive", label: "Status", render: (d) => <Badge tone={d.isActive ? "green" : "slate"}>{d.isActive ? "Visible" : "Hidden"}</Badge> },
    {
      key: "actions", label: "", className: "text-right", render: (d) => (
        <div className="flex justify-end gap-1">
          <RowAction icon={Pencil} label="Edit" onClick={() => setEditing(d)} />
          <RowAction icon={Trash2} label="Delete" tone="red" disabled={!!count[d._id]} onClick={() => window.confirm(`Delete “${d.name}”?`) && remove.mutate(d._id)} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <DataPanel title="Domains" count={domains.data?.length} subtitle="Study areas used by search, menus and /explore pages" actions={<ActionButton icon={Plus} variant="primary" onClick={() => setEditing({})}>New domain</ActionButton>}>
        <DataTable columns={cols} rows={domains.data || []} pending={domains.isPending} error={domains.isError} onRetry={domains.refetch} />
      </DataPanel>

      <DataPanel title="Course → domain" count={courses.length} subtitle="Pick the domain for each course (its specializations follow)">
        <ul className="divide-y divide-slate-100">
          {courses.map((c) => (
            <li key={c._id} className="flex flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm font-medium text-slate-800">{c.name} {c.category && <span className="text-xs text-slate-400">· {c.category}</span>}</span>
              <select value={c.domain || ""} onChange={(e) => setDomain.mutate({ id: c._id, domain: e.target.value })} disabled={setDomain.isPending} aria-label={`Domain for ${c.name}`} className={`${inputCls} sm:max-w-xs ${!c.domain ? "border-rose-300" : ""}`}>
                <option value="">— No domain —</option>
                {(domains.data || []).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </li>
          ))}
        </ul>
      </DataPanel>

      {editing && <DomainForm initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

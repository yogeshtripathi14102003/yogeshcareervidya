"use client";
// Counsellor document portal: pick an admission, see document status, upload more.
import { useState } from "react";
import { AlertTriangle, ArrowLeft, Search, X } from "lucide-react";
import { Panel, PageHeader, StatCard } from "@/components/dashboard";
import { useT } from "@/context/PreferencesContext.jsx";
import { DocDropZone, DocItem, DocPreviewModal, StudentDocsTable, docCounts, useDocumentPortal } from "@/features/counsellor-dashboard";

const TABS = [
  ["all", "All"],
  ["verified", "Verified"],
  ["pending", "Pending docs"],
  ["rejected", "Action required"],
  ["noDocs", "No docs"],
];

function StudentDetail({ student, onBack, upload }) {
  const t = useT();
  const [preview, setPreview] = useState(null);
  const docs = student.documents || [];
  const c = docCounts(docs);

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft size={14} /> {t("Back to list")}
      </button>

      <div className="cv-card flex flex-wrap items-center gap-4 p-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[image:var(--cv-grad-navy)] text-lg font-bold text-white">{student.studentName?.[0]?.toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-slate-800">{student.studentName}</p>
          <p className="text-xs text-slate-500">{[student.course, student.universityName].filter(Boolean).join(" · ")}</p>
          <p className="text-xs text-slate-500">{[student.phone, student.email].filter(Boolean).join(" · ")}</p>
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
          {c.total} {t("docs")}
        </span>
      </div>

      {c.rejected > 0 && (
        <div className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
          <AlertTriangle size={20} className="shrink-0" />
          <div>
            <p className="text-sm font-bold">
              {c.rejected} {t("document(s) failed verification")}
            </p>
            <p className="text-xs">{t("Read the admin's reason below and upload the correct document.")}</p>
          </div>
        </div>
      )}

      {docs.length > 0 && (
        <Panel title={`${t("Uploaded documents")} (${docs.length})`}>
          <div className="space-y-2">
            {docs.map((d) => (
              <DocItem key={d._id} doc={d} onPreview={setPreview} />
            ))}
          </div>
        </Panel>
      )}

      <Panel title="Upload new documents">
        <DocDropZone uploading={upload.isPending} onUpload={(files, clear) => upload.mutate({ id: student._id, files }, { onSuccess: clear })} />
      </Panel>

      <DocPreviewModal doc={preview} onClose={() => setPreview(null)} />
    </div>
  );
}

export default function DocumentUploadPage() {
  const t = useT();
  const p = useDocumentPortal();

  if (p.selected) return <StudentDetail student={p.selected} onBack={() => p.select(null)} upload={p.upload} />;

  return (
    <div className="space-y-4">
      <PageHeader title="Student documents" subtitle="Upload admission documents and track admin verification." />

      <div className="cv-card flex flex-wrap items-center gap-2 p-3">
        <label className="relative min-w-[220px] flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={p.search} onChange={(e) => p.setSearch(e.target.value)} placeholder={t("Search by name, phone or full Aadhaar number…")} className="w-full rounded-lg border bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:ring-1 focus:ring-primary" />
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          {t("Admission month")}
          <input type="month" value={p.month} onChange={(e) => p.setMonth(e.target.value)} className="rounded-lg border bg-white px-2 py-1.5 text-sm" />
        </label>
        {(p.search || p.month) && (
          <button
            onClick={() => {
              p.setSearch("");
              p.setMonth("");
            }}
            className="flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100"
          >
            <X size={11} /> {t("Clear")}
          </button>
        )}
      </div>

      {p.monthStats && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Admissions" value={p.monthStats.admissions} />
          <StatCard label="Pending docs" value={p.monthStats.pendingDocs} tone="amber" />
          <StatCard label="Fully verified" value={p.monthStats.verified} tone="green" />
          <StatCard label="Total docs" value={p.monthStats.totalDocs} tone="slate" />
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={p.tab === id} onClick={() => p.setTab(id)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${p.tab === id ? "border-primary bg-primary text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}>
            {t(label)} ({p.tabCounts[id] ?? 0})
          </button>
        ))}
      </div>

      <Panel title="Your admissions" query={p.query} empty={!p.students.length} bodyClassName="p-0">
        <StudentDocsTable students={p.students} onOpen={p.select} />
      </Panel>
    </div>
  );
}

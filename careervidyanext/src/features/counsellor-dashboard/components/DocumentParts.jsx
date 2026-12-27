"use client";
// Building blocks of the counsellor document portal.
import { useRef, useState } from "react";
import { AlertTriangle, Download, Eye, FileText, Image as ImageIcon, Paperclip, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/context/PreferencesContext.jsx";
import { assetUrl } from "@/lib/api/assets.js";
import { DOC_STATE_META, DOC_STATUS, canPreviewDoc, checkFiles, docCounts, isImageDoc, isPdfDoc, studentDocState } from "../lib/documentUtils.js";

const DocIcon = ({ doc }) => {
  const Icon = isImageDoc(doc) ? ImageIcon : isPdfDoc(doc) ? FileText : Paperclip;
  return <Icon size={18} className="shrink-0 text-slate-400" />;
};

/** Uploaded document row with status, admin reason and preview. */
export function DocItem({ doc, onPreview }) {
  const t = useT();
  const st = DOC_STATUS[doc.status] || DOC_STATUS.pending;
  const rejected = doc.status === "rejected";
  return (
    <div className={`flex items-center gap-3 rounded-lg p-3 ${rejected ? "border border-dashed border-rose-400 bg-rose-50/60" : "border border-slate-100 bg-slate-50"}`}>
      <DocIcon doc={doc} />
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm ${rejected ? "font-bold" : "font-medium"} text-slate-800`}>{doc.fileName}</p>
        {doc.uploadedAt && <p className="text-[11px] text-slate-400">{new Date(doc.uploadedAt).toLocaleDateString("en-IN")}</p>}
        {doc.adminRemark && (
          <p className="mt-1 text-xs text-rose-600">
            <strong>{t("Reason")}:</strong> {doc.adminRemark}
          </p>
        )}
      </div>
      {canPreviewDoc(doc) && (
        <button onClick={() => onPreview(doc)} className="flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold text-primary hover:bg-white">
          <Eye size={12} /> {t("Preview")}
        </button>
      )}
      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${st.cls}`}>{t(st.label)}</span>
    </div>
  );
}

/** Image / PDF preview. Files open from our own server, never a third-party viewer. */
export function DocPreviewModal({ doc, onClose }) {
  const t = useT();
  if (!doc) return null;
  const url = assetUrl(doc.fileUrl, "", { original: true });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={doc.fileName}>
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-800">
            <DocIcon doc={doc} /> <span className="truncate">{doc.fileName}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold text-primary">
              <Download size={12} /> {t("Open")}
            </a>
            <button onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100" aria-label={t("Close")}>
              <X size={18} />
            </button>
          </span>
        </div>
        <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-50 p-3">
          {isImageDoc(doc) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={doc.fileName} className="max-h-[75vh] max-w-full rounded-lg object-contain" />
          ) : (
            <iframe src={url} title={doc.fileName} className="h-[75vh] w-full rounded-lg border-0 bg-white" />
          )}
        </div>
      </div>
    </div>
  );
}

/** Drag-and-drop picker + selected list + upload button. */
export function DocDropZone({ onUpload, uploading }) {
  const t = useT();
  const ref = useRef(null);
  const [drag, setDrag] = useState(false);
  const [files, setFiles] = useState([]);

  const add = (list) => {
    const { ok, bad } = checkFiles(Array.from(list || []));
    if (bad.length) toast.error(t("Some files were skipped: only PDF, DOC, JPG, PNG or WEBP up to 10 MB."));
    setFiles((prev) => [...prev, ...ok]);
  };
  const submit = () => onUpload(files, () => setFiles([]));

  return (
    <div className="space-y-3">
      <button
        type="button"
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add(e.dataTransfer.files);
        }}
        onClick={() => ref.current?.click()}
        className={`flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed p-8 text-center transition ${drag ? "border-primary bg-primary/5" : "border-slate-300 bg-slate-50 hover:border-primary"}`}
      >
        <UploadCloud size={30} className="text-primary" />
        <span className="text-sm font-semibold text-slate-700">{t("Drop files here or click to choose")}</span>
        <span className="text-xs text-slate-400">PDF, DOC, DOCX, JPG, PNG, WEBP · {t("max 10 MB each")}</span>
      </button>
      <input
        ref={ref}
        type="file"
        multiple
        hidden
        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />
      {files.length > 0 && (
        <div className="space-y-2 rounded-lg border p-3">
          <p className="text-xs font-bold uppercase text-slate-500">
            {t("Selected files")} ({files.length})
          </p>
          {files.map((f, i) => (
            <div key={`${f.name}-${i}`} className="flex items-center gap-2 text-sm">
              <Paperclip size={14} className="text-slate-400" />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="text-xs text-slate-400">{Math.ceil(f.size / 1024)} KB</span>
              <button onClick={() => setFiles((p) => p.filter((_, j) => j !== i))} className="text-slate-400 hover:text-rose-600" aria-label={t("Remove")}>
                <X size={14} />
              </button>
            </div>
          ))}
          <button onClick={submit} disabled={uploading} className="mt-2 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
            {uploading ? t("Uploading…") : `${t("Upload")} ${files.length} ${t("file(s)")}`}
          </button>
        </div>
      )}
    </div>
  );
}

/** Admissions table with per-student document state. */
export function StudentDocsTable({ students, onOpen }) {
  const t = useT();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b bg-slate-50 text-left text-[11px] font-bold uppercase text-slate-500">
          <tr>
            {["Student", "Course & university", "Verification", "Pending docs", "Alert", ""].map((h) => (
              <th key={h} className="px-3 py-2">{h && t(h)}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {students.map((s) => {
            const c = docCounts(s.documents);
            const meta = DOC_STATE_META[studentDocState(s)];
            return (
              <tr key={s._id} className="hover:bg-slate-50">
                <td className="px-3 py-2 font-semibold text-slate-800">{s.studentName}</td>
                <td className="px-3 py-2">
                  <p className="text-slate-700">{s.course || "—"}</p>
                  <p className="text-xs text-slate-400">{s.universityName || "—"}</p>
                </td>
                <td className="px-3 py-2">
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${meta.cls}`}>{t(meta.label)}</span>
                </td>
                <td className="px-3 py-2 text-xs">
                  {!c.total ? <span className="text-slate-400">{t("None uploaded")}</span> : c.pending ? <span className="font-semibold text-amber-700">{c.pending} / {c.total}</span> : <span className="font-semibold text-emerald-600">{t("All reviewed")}</span>}
                </td>
                <td className="px-3 py-2 text-xs">
                  {c.rejected ? (
                    <span className="flex items-center gap-1 font-bold text-rose-600">
                      <AlertTriangle size={12} /> {c.rejected} {t("rejected")}
                    </span>
                  ) : (
                    <span className="text-slate-400">{t("All clear")}</span>
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  <button onClick={() => onOpen(s._id)} className="rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-white hover:opacity-90">
                    {t("View / fix")}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

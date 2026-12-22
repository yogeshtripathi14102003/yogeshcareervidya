// Helpers for admission documents (counsellor upload portal).
export const ALLOWED_DOC_EXT = ["pdf", "doc", "docx", "jpg", "jpeg", "png", "webp"];
export const MAX_DOC_BYTES = 10 * 1024 * 1024;

export const DOC_STATUS = {
  pending: { label: "Pending", cls: "border-amber-200 bg-amber-50 text-amber-700" },
  done: { label: "Approved", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  rejected: { label: "Rejected", cls: "border-rose-200 bg-rose-50 text-rose-700" },
};

const ext = (name = "") => name.split(".").pop()?.toLowerCase() || "";
export const isImageDoc = (d) => d?.fileType?.includes("image") || ["jpg", "jpeg", "png", "webp"].includes(ext(d?.fileName));
export const isPdfDoc = (d) => d?.fileType?.includes("pdf") || ext(d?.fileName) === "pdf";
export const canPreviewDoc = (d) => !!d?.fileUrl && (isImageDoc(d) || isPdfDoc(d));

/** Splits picked files into accepted and rejected (wrong type or too big). */
export function checkFiles(list) {
  const ok = [];
  const bad = [];
  for (const f of list) (ALLOWED_DOC_EXT.includes(ext(f.name)) && f.size <= MAX_DOC_BYTES ? ok : bad).push(f);
  return { ok, bad };
}

export const docCounts = (docs = []) => ({
  total: docs.length,
  pending: docs.filter((d) => d.status === "pending").length,
  done: docs.filter((d) => d.status === "done").length,
  rejected: docs.filter((d) => d.status === "rejected").length,
});

/** One verification state per student: noDocs | rejected | pending | verified */
export function studentDocState(student) {
  const c = docCounts(student?.documents);
  if (!c.total) return "noDocs";
  if (c.rejected) return "rejected";
  if (c.pending || c.done < c.total) return "pending";
  return "verified";
}

export const DOC_STATE_META = {
  noDocs: { label: "No docs", cls: "border-slate-200 bg-slate-100 text-slate-500" },
  rejected: { label: "Action required", cls: "border-rose-200 bg-rose-50 text-rose-700" },
  pending: { label: "Pending admin", cls: "border-amber-200 bg-amber-50 text-amber-700" },
  verified: { label: "Verified", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
};

/** "YYYY-MM" of the admission (createdAt), used by the month filter. */
export const admissionMonth = (s) => {
  if (!s?.createdAt) return "";
  const d = new Date(s.createdAt);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

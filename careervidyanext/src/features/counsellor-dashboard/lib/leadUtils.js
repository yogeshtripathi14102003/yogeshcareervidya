// Pure helpers for lead screens (IST-aware dates, remarks, status labels, Excel export).
const IST = "Asia/Kolkata";

export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: IST });

export const formatIST = (date, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  date ? new Date(date).toLocaleDateString("en-IN", { timeZone: IST, ...opts }) : "";

export const isTodayIST = (date) => !!date && new Date(date).toLocaleDateString("en-CA", { timeZone: IST }) === todayIST();

export const remarkUpdatedToday = (lead) => Array.isArray(lead?.historyByDate) && lead.historyByDate.some((d) => d.date === todayIST());

export const latestRemark = (lead) => lead?.historyByDate?.[0]?.entries?.[0]?.remark || "";

export const remarkCount = (lead) =>
  typeof lead?.remarkCount === "number" ? lead.remarkCount : lead?.followUpHistory?.length || 0;

export const leadPhone = (lead) => lead?.phone || lead?.mobile || lead?.contactNo || "";

/** "Not Picked" is shown to counsellors as "Dead Lead". */
export const statusLabel = (s) => (s === "Not Picked" ? "Dead Lead" : s);

export const STATUS_COLORS = {
  New: "bg-blue-50 text-blue-700 border-blue-200",
  "Not Interested": "bg-rose-50 text-rose-700 border-rose-200",
  "Details Shared": "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Follow-up": "bg-amber-50 text-amber-800 border-amber-200",
  "Hot Lead": "bg-pink-50 text-pink-700 border-pink-200",
  "University Issue": "bg-slate-100 text-slate-700 border-slate-300",
  "Fee Issue": "bg-orange-50 text-orange-700 border-orange-200",
  "Distance Issue": "bg-green-50 text-green-800 border-green-200",
  "Language Issue": "bg-purple-50 text-purple-700 border-purple-200",
  "Not Picked": "bg-red-50 text-red-800 border-red-200",
  "Admission Done": "bg-emerald-50 text-emerald-700 border-emerald-200",
};

/** A lead can be marked dead only after 10 days of follow-up. */
export const DEAD_LEAD_MIN_DAYS = 10;
export const canMarkDead = (lead) => (Date.now() - new Date(lead.createdAt)) / 86_400_000 >= DEAD_LEAD_MIN_DAYS;

/** Download leads as .xlsx (xlsx is loaded only when someone exports). */
export async function exportLeadsToExcel(leads, filename) {
  const XLSX = await import("xlsx");
  const rows = leads.map((l) => ({
    "Lead Name": l.name || "",
    "Phone Number": leadPhone(l),
    Course: l.course || "",
    City: l.city || "",
    Status: statusLabel(l.status),
    "Remark Count": remarkCount(l),
    "Latest Remark": latestRemark(l),
    "Next Follow-up": l.followUpDate ? new Date(l.followUpDate).toLocaleString("en-IN", { timeZone: IST }) : "N/A",
    "Created At": formatIST(l.createdAt, {}),
    "Last Updated (IST)": l.updatedAtIST || "",
  }));
  const sheet = XLSX.utils.json_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "MyLeads");
  XLSX.writeFile(book, filename);
}

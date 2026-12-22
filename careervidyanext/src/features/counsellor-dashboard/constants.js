// One list of lead statuses for every counsellor/admin screen.
export const LEAD_STATUSES = [
  "New",
  "Not Interested",
  "Details Shared",
  "Follow-up",
  "Hot Lead",
  "University Issue",
  "Fee Issue",
  "Distance Issue",
  "Language Issue",
  "Not Picked",
  "Admission Done",
];

export const ADMITTED = "Admission Done";
export const HOT = "Hot Lead";

/** "2026-12" -> { fromDate: "2026-12-01", toDate: "2026-12-31" } */
export function monthRange(month) {
  if (!month) return {};
  const [y, m] = month.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return { fromDate: `${month}-01`, toDate: `${month}-${String(last).padStart(2, "0")}` };
}

/** ISO date -> value for <input type="datetime-local"> in local time. */
export function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export const pct = (part, total) => (total ? Math.round((part / total) * 1000) / 10 : 0);

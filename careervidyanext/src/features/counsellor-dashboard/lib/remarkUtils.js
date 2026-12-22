// Pure helpers for the remark audit: flatten a lead's remark history and
// test whether a remark falls in the selected day / month / lifetime scope (IST).
const IST = { timeZone: "Asia/Kolkata" };
const ymd = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toLocaleDateString("en-CA", IST);
};

/** All remark entries of a lead, oldest first: [{ remark, status, date, dateIST }] */
export function remarkLog(lead) {
  if (Array.isArray(lead?.historyByDate) && lead.historyByDate.length) {
    return lead.historyByDate.flatMap((day) =>
      (day.entries || []).map((e) => ({ _id: e._id, remark: e.remark || "", status: e.status || "", date: e.date, dateIST: e.dateIST }))
    );
  }
  for (const c of [lead?.followUpHistory, lead?.remarks, lead?.history]) if (Array.isArray(c) && c.length) return c;
  return [];
}

export const entryDate = (e, fallback) => (e && typeof e === "object" ? e.date || e.createdAt || e.timestamp || fallback : fallback) || null;
export const entryText = (e) => (typeof e === "string" ? e : e?.remark || e?.text || e?.comment || e?.note || "—");
export const rootRemark = (lead) => String(lead?.remark || lead?.latestRemark || "").trim();

export const fmtIST = (d) => (d ? new Date(d).toLocaleString("en-IN", { ...IST, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");

/** scope: "day" | "month" | "lifetime"; date: "YYYY-MM-DD" */
export function inScope(iso, scope, date) {
  if (!iso) return false;
  if (scope === "day") return ymd(iso) === date;
  if (scope === "month") return ymd(iso).slice(0, 7) === date.slice(0, 7);
  return true;
}

/** Entries of one lead inside the scope (plus whether the lead was touched at all). */
export function scopedEntries(lead, scope, date) {
  const log = remarkLog(lead);
  if (log.length) return log.filter((e) => inScope(entryDate(e, lead.updatedAt), scope, date));
  const root = rootRemark(lead);
  return root && inScope(lead.updatedAt, scope, date) ? [{ remark: root, date: lead.updatedAt, dateIST: lead.updatedAtIST }] : [];
}

export const hasNoRemark = (lead) => !remarkLog(lead).length && !rootRemark(lead) && lead.status !== "Not Interested";

export const remarkTotal = (lead) =>
  typeof lead?.remarkCount === "number" ? lead.remarkCount : remarkLog(lead).length || (rootRemark(lead) ? 1 : 0);

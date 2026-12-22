// Excel reports for team leads. xlsx is loaded only when a report is requested.
import { formatIST, latestRemark, leadPhone } from "./leadUtils.js";

const IST = { timeZone: "Asia/Kolkata" };
const fmtTime = (d) => (d ? new Date(d).toLocaleString("en-IN", { ...IST, day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true }) : "—");
const h = (v) => (v != null ? `${v}h` : "—");
const stamp = () => new Date().toISOString().slice(0, 10);

export async function exportMemberReport(member, stats = {}, leads = []) {
  const XLSX = await import("xlsx");
  const summary = [
    ["Counsellor", member.name], ["Email", member.email], ["Phone", member.phone || "—"], ["Status", member.status], [],
    ["REPORT DATE", formatIST(new Date())], [],
    ["PERFORMANCE", ""],
    ["Total Leads", stats.totalLeads || 0], ["Calls Done", stats.callsDone || 0], ["Pending Calls", stats.pendingCalls || 0],
    ["Overdue Calls", stats.overdueCalls || 0], ["Fresh / Uncontacted", stats.freshUncontacted || 0], ["Follow-ups Logged", stats.followUps || 0],
    ["Admissions", stats.admissions || 0], ["Lost Leads", stats.lostLeads || 0], ["Conversion Rate", `${stats.conversionRate || 0}%`],
    ["Avg Response", stats.avgResponseMinutes != null ? `${stats.avgResponseMinutes} min` : "—"],
    ["Avg Resolution", stats.avgResolutionHours != null ? `${stats.avgResolutionHours} hrs` : "—"], [],
    ["WORKING HOURS", ""], ["Today", h(stats.hours?.today)], ["This Week", h(stats.hours?.thisWeek)], ["This Month", h(stats.hours?.thisMonth)], ["All Time", h(stats.hours?.allTime)], [],
    ["ACTIVITY", ""], ["Last Login", fmtTime(member.lastLogin)], ["Last Logout", fmtTime(member.lastLogout)],
  ];
  const rows = leads.map((l) => ({
    "Lead Name": l.name || "", Phone: leadPhone(l), Email: l.email || "", Course: l.course || "", City: l.city || "", State: l.state || "",
    Status: l.status || "", "Remark Count": l.remarkCount || 0, "Latest Remark": latestRemark(l) || l.remark || "",
    "Next Follow-up": l.followUpDate ? new Date(l.followUpDate).toLocaleString("en-IN", IST) : "—",
    "Created At": formatIST(l.createdAt), "Last Updated": fmtTime(l.updatedAt),
  }));
  const counts = Object.entries(leads.reduce((a, l) => ({ ...a, [l.status || "Unknown"]: (a[l.status || "Unknown"] || 0) + 1 }), {})).map(([Status, Count]) => ({ Status, Count }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summary), "Summary");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Leads");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(counts), "Status Breakdown");
  XLSX.writeFile(wb, `${(member.name || "Member").replace(/\s+/g, "_")}_Report_${stamp()}.xlsx`);
}

/** loadLeads(memberId) -> Promise<lead[]> */
export async function exportTeamReport(team, statsById, loadLeads) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const overview = team.map((m) => {
    const s = statsById[m._id] || {};
    return {
      Name: m.name, Email: m.email, Phone: m.phone || "—", Status: m.status, Online: m.isOnline ? "Yes" : "No",
      "Total Leads": s.totalLeads || 0, "Calls Done": s.callsDone || 0, Pending: s.pendingCalls || 0, Overdue: s.overdueCalls || 0,
      "Fresh/Uncontacted": s.freshUncontacted || 0, Admissions: s.admissions || 0, Lost: s.lostLeads || 0, "Conversion %": s.conversionRate || 0,
      "Today Hours": s.hours?.today ?? 0, "Week Hours": s.hours?.thisWeek ?? 0, "Month Hours": s.hours?.thisMonth ?? 0, "Last Login": fmtTime(m.lastLogin),
    };
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(overview), "Team Overview");
  const used = new Set(["Team Overview"]);
  for (const m of team) {
    const leads = await loadLeads(m._id).catch(() => []);
    if (!leads.length) continue;
    let name = (m.name || "Member").replace(/[\\/?*[\]:]/g, "").substring(0, 28);
    while (used.has(name)) name = `${name.substring(0, 26)}_${used.size}`;
    used.add(name);
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(leads.map((l) => ({ Name: l.name || "", Phone: leadPhone(l), Course: l.course || "", City: l.city || "", Status: l.status || "", Remarks: l.remarkCount || 0, "Last Update": fmtTime(l.updatedAt) }))),
      name
    );
  }
  XLSX.writeFile(wb, `Team_Report_${stamp()}.xlsx`);
}

export { fmtTime as fmtDateTimeIST };

// Spreadsheet + PDF rendering for reports.
import XLSX from "xlsx";
import PDFDocument from "pdfkit";

const fmtDate = (d) => new Date(d).toLocaleDateString("en-IN");

// Formula injection guard: lead sources / course names come from public forms. A cell
// starting with = + - @ (or tab/CR) would be executed by Excel/Sheets — prefix it with '.
const safeCell = (v) => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
const safeRows = (rows = []) => rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, safeCell(v)])));

const summaryRows = (r) => [
  { Metric: "Period", Value: r.periodLabel },
  { Metric: "From", Value: fmtDate(r.range.from) },
  { Metric: "To", Value: fmtDate(r.range.to) },
  { Metric: "Total Leads", Value: r.summary.totalLeads },
  { Metric: "Admissions", Value: r.summary.admissions },
  { Metric: "Lost Leads", Value: r.summary.lostLeads },
  { Metric: "Conversion Rate (%)", Value: r.summary.conversionRate },
  { Metric: "Total Visitors", Value: r.summary.totalVisitors },
];

export const toSpreadsheet = (report, format) => {
  const summary = XLSX.utils.json_to_sheet(safeRows(summaryRows(report)));
  if (format === "csv") return { body: XLSX.utils.sheet_to_csv(summary), type: "text/csv", ext: "csv" };

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, summary, "Summary");
  for (const [rows, name] of [
    [report.leadsBySource, "By Source"],
    [report.leadsByStatus, "By Status"],
    [report.topCounselors, "Top Counselors"],
    [report.topCourses, "Top Courses"],
    [report.trafficSources, "Traffic Sources"],
  ]) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(safeRows(rows)), name);
  }
  return {
    body: XLSX.write(wb, { type: "buffer", bookType: "xlsx" }),
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ext: "xlsx",
  };
};

export const pipePdf = (report, res) => {
  const doc = new PDFDocument({ margin: 40 });
  doc.pipe(res);
  doc.fontSize(18).text(`CareerVidya — ${report.periodLabel} Report`, { align: "center" });
  doc.fontSize(10).fillColor("#666").text(`${fmtDate(report.range.from)} – ${fmtDate(report.range.to)}`, { align: "center" });
  doc.moveDown(1.5);
  doc.fillColor("#000").fontSize(13).text("Summary");
  doc.moveDown(0.3).fontSize(10);
  [
    ["Total Leads", report.summary.totalLeads],
    ["Admissions", report.summary.admissions],
    ["Lost Leads", report.summary.lostLeads],
    ["Conversion Rate", `${report.summary.conversionRate}%`],
    ["Total Visitors", report.summary.totalVisitors],
  ].forEach(([label, value]) => doc.text(`${label}: ${value}`));
  doc.moveDown(1);

  const table = (title, rows = [], cols) => {
    if (!rows.length) return;
    doc.fontSize(13).text(title).moveDown(0.3).fontSize(10);
    rows.forEach((row) => doc.text(cols.map(([k, label]) => `${label}: ${row[k]}`).join("   |   ")));
    doc.moveDown(1);
  };
  table("Leads by Source", report.leadsBySource, [["source", "Source"], ["count", "Count"]]);
  table("Leads by Status", report.leadsByStatus, [["status", "Status"], ["count", "Count"]]);
  table("Top Counselors", report.topCounselors, [["name", "Name"], ["totalLeads", "Leads"], ["admissions", "Admissions"]]);
  table("Top Courses", report.topCourses, [["course", "Course"], ["count", "Leads"]]);
  table("Traffic Sources", report.trafficSources, [["source", "Source"], ["count", "Count"]]);

  doc.fontSize(8).fillColor("#999").text(`Generated ${new Date(report.generatedAt).toLocaleString("en-IN")}`, { align: "center" });
  doc.end();
};

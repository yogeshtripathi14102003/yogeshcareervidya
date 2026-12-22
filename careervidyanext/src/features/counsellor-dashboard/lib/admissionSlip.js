// Builds and downloads the "Application Detail Slip" PDF for one admission.
// jsPDF is loaded only when a slip is requested.
const rs = (v) => `Rs. ${Math.floor(Number(v || 0))}`;

export function feeBreakdown(a) {
  const sems = Number(a.semesterCount || 1);
  const sem = Number(a.c_semesterFees || 0);
  const exam = Number(a.c_examFees || 0);
  const reg = Number(a.c_registrationFee || 0);
  const discount = Number(a.c_discount || 0);
  const closing = Number(a.c_totalFees || 0);
  const subTotal = sem * sems + exam * sems + reg;
  return { sems, sem, exam, reg, discount, closing, subTotal, perSem: Math.round(closing / sems) };
}

export async function downloadAdmissionSlip(a) {
  const { default: jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const f = feeBreakdown(a);
  const doc = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
  const date = (d) => (d ? new Date(d).toLocaleDateString("en-IN") : "N/A");

  doc.setFont("courier", "normal");
  doc.setFontSize(18);
  doc.setTextColor(201, 86, 12);
  doc.text("Application Detail SLIP", 14, 20);
  doc.setFontSize(10);
  doc.setTextColor(0);
  doc.text(`Date: ${date(new Date())}`, 14, 28);
  doc.text(`Counselor: ${a.counselorName || ""}`, 14, 33);

  autoTable(doc, {
    startY: 40,
    head: [["Student Details", "Academic Info"]],
    body: [[
      [`Name: ${a.studentName}`, `Father: ${a.fatherName || "N/A"}`, `Mother: ${a.motherName || "N/A"}`,
        `National ID: ${a.adhraNumber ? "[ID Redacted]" : "N/A"}`, `Date of Birth: ${date(a.dob)}`,
        `Phone: ${a.phone}`, `Email: ${a.email || "N/A"}`].join("\n"),
      [`University: ${a.universityName}`, `Course: ${a.course}`, `Branch: ${a.branch || "N/A"}`, `Total Semesters: ${f.sems}`].join("\n"),
    ]],
    theme: "grid",
    headStyles: { fillColor: [7, 52, 127] },
  });

  const accent = { fontStyle: "bold", textColor: [201, 86, 12] };
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 10,
    head: [["Fee Type", "Calculation", "Amount"]],
    body: [
      ["Semester Fees", `${f.sem} x ${f.sems}`, rs(f.sem * f.sems)],
      ["Registration Fee", "One Time", rs(f.reg)],
      ["Exam Fees", `${f.exam} x ${f.sems}`, rs(f.exam * f.sems)],
      ["Subtotal", "Semester + Exam + Reg", rs(f.subTotal)],
      ["Discount", "Applied", `-${rs(f.discount)}`],
      [{ content: "Final Closing Amount", styles: { fontStyle: "bold" } }, "-", { content: rs(f.closing), styles: { fontStyle: "bold" } }],
      [{ content: "Per Semester Payable", styles: accent }, "Total / Sem", { content: rs(f.perSem), styles: accent }],
    ],
    theme: "striped",
    headStyles: { fillColor: [201, 86, 12] },
  });

  const y = doc.lastAutoTable.finalY + 15;
  doc.setFont("courier", "bold");
  doc.text("Note:", 14, y);
  doc.setFont("courier", "normal");
  doc.text(
    [`1. Subtotal (before discount): ${rs(f.subTotal)}`, `2. Final payable amount: ${rs(f.closing)}`,
      `3. Average per semester cost: ${rs(f.perSem)}`, "4. Keep this slip safe for future reference.",
      "5. This is a system generated slip and does not require signature."].join("\n"),
    14,
    y + 5
  );
  doc.save(`Admission_${(a.studentName || "Student").replace(/\s+/g, "_")}.pdf`);
}

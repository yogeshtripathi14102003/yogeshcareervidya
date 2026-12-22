// Excel/CSV employee import + template. NOTE: npm "xlsx@0.18.x" has known CVEs for
// crafted files (prototype pollution / ReDoS). This route is admin-only; upgrade to the
// SheetJS CDN build (>=0.20.2) or switch to exceljs.
import XLSX from "xlsx";
import { ApiError } from "../../common/utils/ApiError.js";
import { employeeService } from "./employee.service.js";

const MAX_ROWS = 5000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const norm = (k) => k.toLowerCase().replace(/[\s_-]/g, "");

const parseDate = (val) => {
  if (!val) return "";
  if (typeof val === "number") {
    const d = XLSX.SSF.parse_date_code(val);
    if (d) return `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) return val.toISOString().split("T")[0];
  if (typeof val === "string") {
    const parts = val.trim().split(/[/.-]/);
    if (parts.length === 3) {
      const [a, b, c] = parts;
      if (a.length === 4 && Number(a) > 1900) return `${a}-${b.padStart(2, "0")}-${c.padStart(2, "0")}`;
      if (Number(c) > 1900) return `${c}-${b.padStart(2, "0")}-${a.padStart(2, "0")}`; // DD-MM-YYYY
    }
  }
  return "";
};

const pick = (row, names) => {
  const wanted = names.map(norm);
  const key = Object.keys(row).find((k) => wanted.includes(norm(k)));
  return key === undefined ? "" : row[key];
};
const str = (row, names) => String(pick(row, names) ?? "").trim();

export const importEmployees = async (buffer) => {
  const wb = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
  if (!rows.length) throw ApiError.badRequest("File is empty or has no data rows");
  if (rows.length > MAX_ROWS) throw ApiError.badRequest(`Max ${MAX_ROWS} rows per file`);

  const records = [];
  const parseErrors = [];
  rows.forEach((row, i) => {
    const r = i + 2; // spreadsheet row (header is row 1)
    const rec = {
      row: r,
      empId: str(row, ["empid", "employeeid", "emp_id", "id"]),
      name: str(row, ["name", "fullname", "employeename", "emp_name"]),
      email: str(row, ["email", "emailaddress", "mail", "email_id"]).toLowerCase(),
      phone: str(row, ["phone", "mobile", "contact", "phonenumber"]),
      department: str(row, ["department", "dept", "division"]),
      designation: str(row, ["designation", "role", "position", "title", "jobtitle"]),
    };
    const dobRaw = pick(row, ["dob", "dateofbirth", "birthdate", "birthday"]);
    const joinRaw = pick(row, ["joiningdate", "dateofjoining", "doj", "joindate", "hiredate"]);
    rec.dob = parseDate(dobRaw);
    rec.joiningDate = parseDate(joinRaw);

    if (!rec.empId || !rec.name || !rec.email || !rec.department || !rec.designation)
      return parseErrors.push(`Row ${r}: Missing required fields — "${rec.name || "unknown"}"`);
    if (!rec.dob) return parseErrors.push(`Row ${r}: Invalid DOB for "${rec.name}" — "${dobRaw}"`);
    if (!rec.joiningDate) return parseErrors.push(`Row ${r}: Invalid Joining Date for "${rec.name}" — "${joinRaw}"`);
    if (!EMAIL.test(rec.email)) return parseErrors.push(`Row ${r}: Invalid email "${rec.email}" for "${rec.name}"`);
    records.push(rec);
  });

  const result = await employeeService.bulkCreate(records);
  return {
    total: rows.length,
    created: result.created,
    skipped: result.skipped + (rows.length - records.length),
    errors: [...parseErrors, ...result.errors],
  };
};

export const templateBuffer = () => {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ["EmpId", "Name", "Email", "Phone", "Department", "Designation", "DOB", "JoiningDate"],
    ["EMP001", "Priya Sharma", "priya@company.com", "+91 98765 43210", "Engineering", "Software Engineer", "1992-03-15", "2020-06-01"],
    ["EMP002", "Rahul Kumar", "rahul@company.com", "+91 87654 32109", "HR", "HR Manager", "1988-11-20", "2018-09-15"],
  ]);
  ws["!cols"] = [10, 20, 28, 18, 14, 22, 14, 14].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, ws, "Employees");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
};

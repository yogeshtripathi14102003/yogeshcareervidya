import Employee from "../../../models/counselor/Employee.js";
import { ApiError } from "../../common/utils/ApiError.js";

const DAY = 86400000;
const mustExist = (e) => {
  if (!e) throw ApiError.notFound("Employee not found");
  return e;
};

const nextOccurrence = (date, today) => {
  const d = new Date(date);
  const next = new Date(today.getFullYear(), d.getMonth(), d.getDate());
  if (next < today) next.setFullYear(today.getFullYear() + 1);
  return next;
};

export const employeeService = {
  async list({ q, department, active, page = 1, limit = 10 }) {
    const filter = {
      ...(department && { department }),
      ...(active !== undefined && { active }),
      ...(q && { $text: { $search: q } }),
    };
    const [total, data] = await Promise.all([
      Employee.countDocuments(filter),
      Employee.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    ]);
    return { data, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  },

  getById: async (id) => mustExist(await Employee.findById(id).lean()),

  async create(input) {
    if (await Employee.exists({ empId: input.empId })) throw ApiError.conflict(`Employee ID "${input.empId}" already exists`);
    return Employee.create(input);
  },

  update: async (id, changes) => mustExist(await Employee.findByIdAndUpdate(id, { $set: changes }, { new: true, runValidators: true }).lean()),
  remove: async (id) => mustExist(await Employee.findByIdAndDelete(id).lean()),

  async toggleActive(id) {
    return mustExist(await Employee.findByIdAndUpdate(id, [{ $set: { active: { $not: "$active" } } }], { new: true }).lean());
  },

  /** Upcoming birthdays / work anniversaries of active employees. */
  async alerts({ days = 30, type } = {}) {
    const employees = await Employee.find({ active: true }).lean();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const out = [];
    for (const emp of employees) {
      if (emp.dob && (!type || type === "birthday")) {
        const next = nextOccurrence(emp.dob, today);
        const daysUntil = Math.round((next - today) / DAY);
        if (daysUntil <= (emp.alertDobDays ?? days)) out.push({ employee: emp, type: "birthday", daysUntil, date: next.toISOString().split("T")[0] });
      }
      if (emp.joiningDate && (!type || type === "anniversary")) {
        const next = nextOccurrence(emp.joiningDate, today);
        const daysUntil = Math.round((next - today) / DAY);
        const yearsCompleting = next.getFullYear() - new Date(emp.joiningDate).getFullYear();
        if (daysUntil <= (emp.alertAnnivDays ?? days) && yearsCompleting > 0)
          out.push({ employee: emp, type: "anniversary", daysUntil, date: next.toISOString().split("T")[0], yearsCompleting });
      }
    }
    return out.sort((a, b) => a.daysUntil - b.daysUntil);
  },

  async stats() {
    const [total, active, alerts, byDept] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ active: true }),
      employeeService.alerts({ days: 30 }),
      Employee.aggregate([{ $match: { active: true } }, { $group: { _id: "$department", count: { $sum: 1 } } }]),
    ]);
    return {
      total,
      active,
      inactive: total - active,
      todayAlerts: alerts.filter((a) => a.daysUntil === 0).length,
      weekAlerts: alerts.filter((a) => a.daysUntil <= 7).length,
      monthAlerts: alerts.length,
      byDepartment: Object.fromEntries(byDept.map((d) => [d._id, d.count])),
    };
  },

  /** Insert parsed spreadsheet rows; duplicates (empId or email) are reported, not fatal. */
  async bulkCreate(records) {
    const existing = new Set((await Employee.find({ empId: { $in: records.map((r) => r.empId) } }).select("empId").lean()).map((e) => e.empId));
    const errors = [];
    const toInsert = [];
    records.forEach((rec) => {
      if (existing.has(rec.empId)) errors.push(`Row ${rec.row}: EmpId "${rec.empId}" already exists`);
      else toInsert.push({ ...rec, alertDobDays: 7, alertAnnivDays: 7, active: true });
    });

    let created = 0;
    if (toInsert.length) {
      try {
        created = (await Employee.insertMany(toInsert, { ordered: false })).length;
      } catch (err) {
        // ordered:false keeps going past duplicates; report the failed rows instead of a 500
        if (!err.writeErrors && err.code !== 11000) throw err;
        created = err.insertedDocs?.length ?? err.result?.insertedCount ?? 0;
        for (const we of err.writeErrors || [err]) {
          const rec = toInsert[we.index ?? -1];
          errors.push(`Row ${rec?.row ?? "?"}: duplicate ${Object.keys(we.err?.keyValue || we.keyValue || { value: 1 }).join(", ")}`);
        }
      }
    }
    return { created, skipped: records.length - created, errors };
  },
};

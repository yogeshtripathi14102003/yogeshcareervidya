import AdmissionFees from "../../../models/counselor/Admissionfess.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { createSchema } from "./admissionFee.validation.js";

const mustExist = (d) => {
  if (!d) throw ApiError.notFound("Data Not Found");
  return d;
};

export const admissionFeeService = {
  create: (input) => AdmissionFees.create(input),
  list: () => AdmissionFees.find().sort({ createdAt: -1 }).lean(),
  getById: async (id) => mustExist(await AdmissionFees.findById(id).lean()),
  update: async (id, changes) => mustExist(await AdmissionFees.findByIdAndUpdate(id, { $set: changes }, { new: true, runValidators: true }).lean()),
  remove: async (id) => mustExist(await AdmissionFees.findByIdAndDelete(id).lean()),

  // Spreadsheet import: valid rows are inserted, invalid ones are reported back by row number.
  async bulkCreate(rows) {
    if (!Array.isArray(rows)) throw ApiError.badRequest("Send data in array format");
    if (rows.length === 0) throw ApiError.badRequest("Empty data not allowed");
    if (rows.length > 2000) throw ApiError.badRequest("Max 2000 rows per upload");

    const valid = [];
    const rejected = [];
    rows.forEach((row, i) => {
      const r = createSchema.safeParse(row);
      if (r.success) valid.push(r.data);
      else rejected.push({ row: i + 1, error: r.error.issues[0]?.message });
    });
    if (!valid.length) throw ApiError.badRequest("No valid data found", { details: { rejected: rejected.slice(0, 50) } });

    try {
      const inserted = await AdmissionFees.insertMany(valid, { ordered: false });
      return { inserted, rejected };
    } catch (err) {
      if (err.code === 11000) throw ApiError.conflict("Duplicate records found");
      throw err;
    }
  },
};

import University from "../../../models/Admin/University.js";

const FIELDS = "name slug universityImage background approvals recognition admission courses";

export const compareService = {
  universities: (ids) => University.find({ _id: { $in: ids } }).select(FIELDS).lean(),
};

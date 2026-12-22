import OurStudent from "../../../models/Admin/ourStudent.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { cache } from "../../common/services/cache.service.js";

const LIST_KEY = "ourstudent:all";

export const ourStudentService = {
  list: () => cache.wrap(LIST_KEY, 600, () => OurStudent.find().sort({ createdAt: -1 }).lean()),

  async create({ name, company }, { image, companyLogo }) {
    if (!image || !companyLogo) throw ApiError.badRequest("Student image and company logo are required");
    const doc = await OurStudent.create({ name, company, image, companyLogo });
    await cache.invalidate(LIST_KEY);
    return doc;
  },

  async update(id, changes, { image, companyLogo }) {
    const $set = { ...changes, ...(image && { image }), ...(companyLogo && { companyLogo }) };
    const doc = await OurStudent.findByIdAndUpdate(id, { $set }, { new: true, runValidators: true }).lean();
    if (!doc) throw ApiError.notFound("Student not found");
    await cache.invalidate(LIST_KEY);
    return doc;
  },

  async remove(id) {
    const doc = await OurStudent.findByIdAndDelete(id).lean();
    if (!doc) throw ApiError.notFound("Student not found");
    await cache.invalidate(LIST_KEY);
  },
};

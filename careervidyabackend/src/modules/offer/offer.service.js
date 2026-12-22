import Content from "../../../models/Admin/OfferModel.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { cache } from "../../common/services/cache.service.js";

const KEY = "offer:";
const fresh = () => cache.invalidatePrefix(KEY);

const mustExist = (doc) => {
  if (!doc) throw ApiError.notFound("Content not found");
  return doc;
};

export const offerService = {
  list: () => cache.wrap(`${KEY}all`, 300, () => Content.find().sort({ createdAt: -1 }).lean()),
  listByType: (type) => cache.wrap(`${KEY}type:${type}`, 300, () => Content.find({ type }).sort({ createdAt: -1 }).lean()),
  getById: async (id) => mustExist(await Content.findById(id).lean()),

  async create(input) {
    const doc = await Content.create(input);
    await fresh();
    return doc;
  },

  async update(id, changes) {
    const doc = mustExist(await Content.findByIdAndUpdate(id, { $set: changes }, { new: true, runValidators: true }).lean());
    await fresh();
    return doc;
  },

  async remove(id) {
    mustExist(await Content.findByIdAndDelete(id).lean());
    await fresh();
  },
};

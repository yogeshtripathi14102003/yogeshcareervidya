import Notification from "../../../models/Admin/Notification.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { cache } from "../../common/services/cache.service.js";

const LIST_KEY = "notifications:all";

const mustExist = (doc) => {
  if (!doc) throw ApiError.notFound("Notification not found");
  return doc;
};

export const notificationService = {
  list: () => cache.wrap(LIST_KEY, 120, () => Notification.find().sort({ createdAt: -1 }).lean()),
  getById: async (id) => mustExist(await Notification.findById(id).lean()),

  async create(input) {
    const doc = await Notification.create(input);
    await cache.invalidate(LIST_KEY);
    return doc;
  },

  async update(id, changes) {
    const doc = mustExist(await Notification.findByIdAndUpdate(id, { $set: changes }, { new: true, runValidators: true }).lean());
    await cache.invalidate(LIST_KEY);
    return doc;
  },

  async remove(id) {
    mustExist(await Notification.findByIdAndDelete(id).lean());
    await cache.invalidate(LIST_KEY);
  },
};

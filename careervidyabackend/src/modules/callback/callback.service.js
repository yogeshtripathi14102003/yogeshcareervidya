// Business logic only — no req/res here, so it is reusable from jobs, sockets, tests.
import CallbackRequest from "../../../models/Admin/Callback.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { messaging } from "../../common/services/messaging/index.js";

const DEFAULTS = {
  gender: "Other",
  course: "Not Specified",
  state: "Not Specified",
  fullAddress: "Not Provided",
  preferredDate: null,
  preferredTime: null,
};

export const callbackService = {
  async create(input) {
    const doc = await CallbackRequest.create({ ...DEFAULTS, ...input });
    // Acknowledge the lead on SMS/WhatsApp — silently skipped until Twilio keys are set.
    messaging
      .notify({ channels: ["whatsapp", "sms"], to: doc.mobileNumber, template: "callbackReceived", data: { name: doc.fullName.split(" ")[0] } })
      .catch(() => {});
    return doc;
  },

  async list({ status, page, limit } = {}) {
    const filter = status ? { status } : {};
    const query = CallbackRequest.find(filter).sort({ createdAt: -1 }).lean();
    if (page && limit) query.skip((page - 1) * limit).limit(limit);
    const [items, total] = await Promise.all([query, CallbackRequest.countDocuments(filter)]);
    return { items, total };
  },

  async getById(id) {
    const doc = await CallbackRequest.findById(id).lean();
    if (!doc) throw ApiError.notFound("Request not found");
    return doc;
  },

  async update(id, changes) {
    const doc = await CallbackRequest.findByIdAndUpdate(id, { $set: changes }, { new: true, runValidators: true }).lean();
    if (!doc) throw ApiError.notFound("Request not found");
    return doc;
  },

  async remove(id) {
    const doc = await CallbackRequest.findByIdAndDelete(id).lean();
    if (!doc) throw ApiError.notFound("Request not found");
    return doc;
  },
};

export default callbackService;

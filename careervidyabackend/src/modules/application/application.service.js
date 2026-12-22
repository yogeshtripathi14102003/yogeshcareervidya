import Application from "../../../models/Admin/applyModel.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { messaging } from "../../common/services/messaging/index.js";
import { logger } from "../../config/logger.js";
import { statusEmail } from "./application.emails.js";

const mustExist = (a) => {
  if (!a) throw ApiError.notFound("Application not found");
  return a;
};

export const applicationService = {
  async create(input, { resume, additionalDocument }) {
    if (!resume) throw ApiError.badRequest("Resume is required");
    return Application.create({
      ...input,
      resume: resume.path,
      resumePublicId: resume.filename,
      ...(additionalDocument && { additionalDocument: additionalDocument.path, additionalDocumentPublicId: additionalDocument.filename }),
    });
  },

  list: () => Application.find().sort({ createdAt: -1 }).lean(),
  getById: async (id) => mustExist(await Application.findById(id).lean()),

  async update(id, changes, { resume, additionalDocument }) {
    const $set = {
      ...changes,
      ...(resume && { resume: resume.path, resumePublicId: resume.filename }),
      ...(additionalDocument && { additionalDocument: additionalDocument.path, additionalDocumentPublicId: additionalDocument.filename }),
    };
    return mustExist(await Application.findByIdAndUpdate(id, { $set }, { new: true, runValidators: true }).lean());
  },

  // The admin "Send Email" dialog sends notify:true — the applicant is actually e-mailed now.
  // The plain status dropdown just changes the status.
  async setStatus(id, { status, description, notify }) {
    const app = mustExist(await Application.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean());
    let emailed = false;
    if (app.email && (notify || description)) {
      emailed = true;
      messaging.queue.email(statusEmail(app, status, description)).catch((err) => logger.warn("Application status email failed", { err: err.message }));
    }
    return { app, emailed };
  },

  remove: async (id) => mustExist(await Application.findByIdAndDelete(id).lean()),
};

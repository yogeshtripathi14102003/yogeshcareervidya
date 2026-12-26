// Bodies keep the old shape ({ message, data }) read by the admin resume pages.
import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { firstFile } from "../../common/middlewares/upload.middleware.js";
import { applicationService as svc } from "./application.service.js";
import { streamApplicationFile } from "./application.file.js";

const files = (req) => ({ resume: firstFile(req, "resume"), additionalDocument: firstFile(req, "additionalDocument") });

export const create = asyncHandler(async (req, res) => {
  const app = await svc.create(req.body, files(req));
  created(res, { message: "Application submitted successfully", data: { _id: app._id, name: app.name, status: app.status } });
});
export const list = asyncHandler(async (_req, res) => sendSuccess(res, { message: "Applications fetched", data: await svc.list() }));
export const getById = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.getById(req.params.id) }));
export const update = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: "Application updated successfully", data: await svc.update(req.params.id, req.body, files(req)) })
);
export const setStatus = asyncHandler(async (req, res) => {
  const { app, emailed } = await svc.setStatus(req.params.id, req.body);
  sendSuccess(res, { message: emailed ? "Status updated and applicant e-mailed" : "Status updated successfully", data: app });
});
export const remove = asyncHandler(async (req, res) => sendSuccess(res, { message: "Application deleted successfully", data: await svc.remove(req.params.id) }));

/** GET /:id/file/:field — the resume / document itself, for the in-page viewer. */
export const file = asyncHandler(async (req, res) => streamApplicationFile(req.params.id, req.params.field, res));

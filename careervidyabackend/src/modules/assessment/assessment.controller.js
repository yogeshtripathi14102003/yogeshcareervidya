import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { assessmentService as svc } from "./assessment.service.js";

// public
export const list = asyncHandler(async (_req, res) => sendSuccess(res, { data: await svc.listPublic() }));
export const take = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.getForTaking(req.params.slug, req.user) }));
export const submit = asyncHandler(async (req, res) =>
  created(res, { message: "Your result is ready", data: await svc.submit(req.params.slug, req.body.answers, req.user) })
);

// the student's own reports
export const mine = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.myAttempts(req.user) }));
export const report = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.myAttempt(req.params.id, req.user) }));

// admin
export const adminList = asyncHandler(async (_req, res) => sendSuccess(res, { data: await svc.adminList() }));
export const adminGet = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.adminGet(req.params.id) }));
export const create = asyncHandler(async (req, res) => created(res, { message: "Test created", data: await svc.save(null, req.body) }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, { message: "Test saved", data: await svc.save(req.params.id, req.body) }));
export const remove = asyncHandler(async (req, res) => sendSuccess(res, { message: "Test deleted", data: await svc.remove(req.params.id) }));
export const attempts = asyncHandler(async (req, res) => {
  const { rows, total } = await svc.attempts(req.query);
  sendSuccess(res, { data: rows, meta: { total } });
});
export const attemptDetail = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.attemptDetail(req.params.id) }));

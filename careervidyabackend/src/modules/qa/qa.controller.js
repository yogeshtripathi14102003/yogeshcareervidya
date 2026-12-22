import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { qaService as svc } from "./qa.service.js";

export const createQuestion = asyncHandler(async (req, res) => created(res, { data: await svc.createQuestion(req.user, req.body) }));

export const listQuestions = asyncHandler(async (req, res) => {
  const { data, ...rest } = await svc.listQuestions(req.query);
  sendSuccess(res, { data, extra: rest }); // { data, total, page, totalPages, categories }
});

export const listMine = asyncHandler(async (req, res) => {
  const { data, ...rest } = await svc.listMine(req.user, req.query);
  sendSuccess(res, { data, extra: rest });
});

export const getThread = asyncHandler(async (req, res) => sendSuccess(res, { extra: await svc.getThread(req.params.id) }));
export const close = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.setStatus(req.user, req.params.id, "closed") }));
export const reopen = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.setStatus(req.user, req.params.id, "open") }));

export const createAnswer = asyncHandler(async (req, res) =>
  created(res, { data: await svc.createAnswer(req.user, req.params.questionId, req.body) })
);
export const updateAnswer = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.updateAnswer(req.user, req.params.id, req.body) }));
export const toggleHelpful = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.toggleHelpful(req.user, req.params.id) }));

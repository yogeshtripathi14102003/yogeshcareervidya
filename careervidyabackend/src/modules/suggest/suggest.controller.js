import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { suggestService } from "./suggest.service.js";

export const options = asyncHandler(async (_req, res) => sendSuccess(res, { data: await suggestService.options() }));

export const submit = asyncHandler(async (req, res) => {
  const result = await suggestService.submit(req.body, { userAgent: req.get("user-agent") || "" });
  (result.duplicate ? sendSuccess : created)(res, { message: "Thanks! Here are universities that suit you.", data: result });
});

export const result = asyncHandler(async (req, res) => sendSuccess(res, { data: await suggestService.result(req.params.code) }));

export const list = asyncHandler(async (req, res) => {
  const { data, pagination } = await suggestService.list(req.query);
  sendSuccess(res, { data, meta: { pagination } });
});

export const getOne = asyncHandler(async (req, res) => sendSuccess(res, { data: await suggestService.getById(req.params.id) }));

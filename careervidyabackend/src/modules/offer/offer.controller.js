import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { offerService } from "./offer.service.js";

export const list = asyncHandler(async (_req, res) => sendSuccess(res, { data: await offerService.list() }));
export const listByType = asyncHandler(async (req, res) => sendSuccess(res, { data: await offerService.listByType(req.params.type) }));
export const getById = asyncHandler(async (req, res) => sendSuccess(res, { data: await offerService.getById(req.params.id) }));
export const create = asyncHandler(async (req, res) => created(res, { data: await offerService.create(req.body) }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, { data: await offerService.update(req.params.id, req.body) }));
export const remove = asyncHandler(async (req, res) => {
  await offerService.remove(req.params.id);
  sendSuccess(res, { message: "Deleted successfully" });
});

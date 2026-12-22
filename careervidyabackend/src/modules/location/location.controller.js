import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess } from "../../common/utils/ApiResponse.js";
import { locationService as svc } from "./location.service.js";

export const states = asyncHandler(async (_req, res) => sendSuccess(res, { extra: { states: await svc.states() } }));
export const districts = asyncHandler(async (req, res) => sendSuccess(res, { extra: { districts: await svc.districts(req.params.state) } }));
export const bulk = asyncHandler(async (req, res) => sendSuccess(res, { message: "Bulk upload completed", extra: await svc.bulkUpsert(req.body) }));

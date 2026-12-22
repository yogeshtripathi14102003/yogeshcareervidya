import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess } from "../../common/utils/ApiResponse.js";
import { securityConfigService as svc } from "./securityConfig.service.js";

export const get = asyncHandler(async (_req, res) => sendSuccess(res, { data: await svc.get() }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.update(req.body) }));

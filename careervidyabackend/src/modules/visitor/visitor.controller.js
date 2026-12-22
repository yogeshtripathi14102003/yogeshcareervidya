import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess } from "../../common/utils/ApiResponse.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { visitorService as svc } from "./visitor.service.js";

export const track = asyncHandler(async (req, res) => {
  // req.ip honours `trust proxy` (one hop: nginx). Raw X-Forwarded-For was spoofable.
  if (!req.ip) throw ApiError.badRequest("IP not detected");
  const { isNew } = await svc.track(req.ip, String(req.headers["user-agent"] || "").slice(0, 500), req.body);
  sendSuccess(res, { status: isNew ? 201 : 200, message: isNew ? "New visitor tracked" : "Returning visitor tracked" });
});

export const total = asyncHandler(async (_req, res) => sendSuccess(res, { extra: { totalVisitors: await svc.totalVisits() } }));
export const unique = asyncHandler(async (req, res) => sendSuccess(res, { extra: { visitors: await svc.unique(req.query) } }));
export const daily = asyncHandler(async (_req, res) => sendSuccess(res, { extra: { dailyVisitors: await svc.daily() } }));
export const getById = asyncHandler(async (req, res) => sendSuccess(res, { extra: { visitor: await svc.getById(req.params.id) } }));

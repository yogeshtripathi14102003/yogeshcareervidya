// Response bodies are the raw documents/arrays (not the {success,data} envelope)
// because the public notification bar and admin manager read them directly.
import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { notificationService } from "./notification.service.js";

export const list = asyncHandler(async (_req, res) => res.json(await notificationService.list()));
export const getById = asyncHandler(async (req, res) => res.json(await notificationService.getById(req.params.id)));
export const create = asyncHandler(async (req, res) => res.status(201).json(await notificationService.create(req.body)));
export const update = asyncHandler(async (req, res) => res.json(await notificationService.update(req.params.id, req.body)));
export const remove = asyncHandler(async (req, res) => {
  await notificationService.remove(req.params.id);
  res.json({ success: true, message: "Notification deleted successfully" });
});

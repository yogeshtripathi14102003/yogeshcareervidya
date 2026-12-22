import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { ticketService as svc } from "./ticket.service.js";

export const create = asyncHandler(async (req, res) => created(res, { data: await svc.create(req.user, req.body) }));
export const list = asyncHandler(async (req, res) => {
  const data = await svc.list(req.user, req.query);
  sendSuccess(res, { data, extra: { count: data.length } });
});
export const getById = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.getById(req.user, req.params.id) }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.update(req.user, req.params.id, req.body) }));
export const remove = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id);
  sendSuccess(res, { message: "Ticket deleted successfully" });
});
export const message = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.message(req.params.ticketId, req.body.message) }));
export const resolve = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.resolve(req.user, req.params.ticketId, req.body) }));
export const broadcast = asyncHandler(async (req, res) => {
  const { entry, count } = await svc.broadcast(req.body.message);
  sendSuccess(res, { message: `Broadcast sent to ${count} tickets`, data: entry });
});
export const listBroadcasts = asyncHandler(async (_req, res) => sendSuccess(res, { data: await svc.listBroadcasts() }));
export const removeBroadcast = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: "Broadcast notification removed from all active logs successfully.", extra: { modifiedCount: await svc.removeBroadcast(req.params.id) } })
);

import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { contactService } from "./contact.service.js";

export const create = asyncHandler(async (req, res) => {
  const q = await contactService.create(req.body, req.headers["user-agent"]);
  created(res, { message: "Query submitted successfully!", data: { _id: q._id, name: q.name, createdAt: q.createdAt } });
});

export const list = asyncHandler(async (_req, res) => sendSuccess(res, { data: await contactService.list() }));

export const remove = asyncHandler(async (req, res) => {
  await contactService.remove(req.params.id);
  sendSuccess(res, { message: "Deleted successfully" });
});

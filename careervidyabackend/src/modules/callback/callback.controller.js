// HTTP layer only: read the (already validated) request, call the service, shape the response.
import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { callbackService } from "./callback.service.js";

export const createRequest = asyncHandler(async (req, res) => {
  const data = await callbackService.create(req.body);
  created(res, { message: "Request submitted successfully!", data: { _id: data._id } });
});

export const createQuick = asyncHandler(async (req, res) => {
  const { name, mobile, goal, source } = req.body;
  const data = await callbackService.create({
    fullName: name,
    mobileNumber: mobile,
    course: [goal, source && `(${source})`].filter(Boolean).join(" ") || undefined,
  });
  created(res, { message: "Request submitted successfully!", data: { _id: data._id } });
});

export const getAllRequests = asyncHandler(async (req, res) => {
  const { items, total } = await callbackService.list(req.query);
  sendSuccess(res, { data: items, extra: { count: items.length, total } });
});

export const getRequestById = asyncHandler(async (req, res) => {
  sendSuccess(res, { data: await callbackService.getById(req.params.id) });
});

export const updateRequest = asyncHandler(async (req, res) => {
  const data = await callbackService.update(req.params.id, req.body);
  sendSuccess(res, { message: "Request updated successfully", data });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const data = await callbackService.update(req.params.id, { status: req.body.status });
  sendSuccess(res, { message: "Status updated successfully", data });
});

export const deleteRequest = asyncHandler(async (req, res) => {
  await callbackService.remove(req.params.id);
  sendSuccess(res, { message: "Request deleted successfully" });
});

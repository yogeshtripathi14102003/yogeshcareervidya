import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { admissionFeeService as svc } from "./admissionFee.service.js";

export const create = asyncHandler(async (req, res) => created(res, { message: "Admission Fees Added Successfully", data: await svc.create(req.body) }));
export const list = asyncHandler(async (_req, res) => {
  const data = await svc.list();
  sendSuccess(res, { data, extra: { total: data.length } });
});
export const getById = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.getById(req.params.id) }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, { message: "Updated Successfully", data: await svc.update(req.params.id, req.body) }));
export const remove = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id);
  sendSuccess(res, { message: "Deleted Successfully" });
});
export const bulk = asyncHandler(async (req, res) => {
  const { inserted, rejected } = await svc.bulkCreate(req.body);
  created(res, { message: "Bulk Upload Successful", data: inserted, extra: { totalInserted: inserted.length, rejected } });
});

import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { employeeService as svc } from "./employee.service.js";
import { importEmployees, templateBuffer } from "./employee.import.js";

export const list = asyncHandler(async (req, res) => {
  const { data, pagination } = await svc.list(req.query);
  sendSuccess(res, { data, extra: { pagination } });
});
export const getById = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.getById(req.params.id) }));
export const create = asyncHandler(async (req, res) => created(res, { message: "Employee created successfully", data: await svc.create(req.body) }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, { message: "Employee updated successfully", data: await svc.update(req.params.id, req.body) }));
export const remove = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id);
  sendSuccess(res, { message: "Employee deleted successfully" });
});
export const toggle = asyncHandler(async (req, res) => {
  const data = await svc.toggleActive(req.params.id);
  sendSuccess(res, { message: `Employee ${data.active ? "activated" : "deactivated"}`, data });
});
export const alerts = asyncHandler(async (req, res) => {
  const data = await svc.alerts(req.query);
  sendSuccess(res, { data, extra: { total: data.length } });
});
export const stats = asyncHandler(async (_req, res) => sendSuccess(res, { data: await svc.stats() }));

export const upload = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest("No file uploaded");
  sendSuccess(res, { extra: await importEmployees(req.file.buffer) });
});

export const template = asyncHandler(async (_req, res) => {
  res.setHeader("Content-Disposition", 'attachment; filename="employees_template.xlsx"');
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.send(templateBuffer());
});

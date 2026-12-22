import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { jobService } from "./job.service.js";

export const list = asyncHandler(async (req, res) => sendSuccess(res, { data: await jobService.list(req.query) }));
export const getOne = asyncHandler(async (req, res) => sendSuccess(res, { data: await jobService.getByJobId(req.params.jobId) }));
export const create = asyncHandler(async (req, res) => created(res, { message: "Job Added", data: await jobService.create(req.body) }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, { message: "Updated", data: await jobService.update(req.params.jobId, req.body) }));
export const remove = asyncHandler(async (req, res) => {
  await jobService.remove(req.params.jobId);
  sendSuccess(res, { message: "Deleted" });
});

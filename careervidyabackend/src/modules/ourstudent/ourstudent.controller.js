import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { firstFile } from "../../common/middlewares/upload.middleware.js";
import { ourStudentService } from "./ourstudent.service.js";

// The model stores plain URLs for these two images.
const images = (req) => ({
  image: firstFile(req, "image")?.path,
  companyLogo: firstFile(req, "companyLogo")?.path,
});

export const list = asyncHandler(async (_req, res) => sendSuccess(res, { data: await ourStudentService.list() }));
export const create = asyncHandler(async (req, res) => created(res, { data: await ourStudentService.create(req.body, images(req)) }));
export const update = asyncHandler(async (req, res) =>
  sendSuccess(res, { data: await ourStudentService.update(req.params.id, req.body, images(req)) })
);
export const remove = asyncHandler(async (req, res) => {
  await ourStudentService.remove(req.params.id);
  sendSuccess(res, { message: "Student deleted", extra: { msg: "Student deleted" } });
});

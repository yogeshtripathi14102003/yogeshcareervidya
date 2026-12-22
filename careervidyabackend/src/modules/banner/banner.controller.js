// Response shapes match the old API (raw arrays, { msg, banner }) used by the slider and admin pages.
import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { fileRef, firstFile } from "../../common/middlewares/upload.middleware.js";
import { bannerService } from "./banner.service.js";

const images = (req) => ({
  desktopImage: fileRef(firstFile(req, "desktopImage")),
  mobileImage: fileRef(firstFile(req, "mobileImage")),
});

export const listAll = asyncHandler(async (_req, res) => res.json(await bannerService.listAll()));

export const listActive = asyncHandler(async (req, res) => {
  res.set("Cache-Control", "public, max-age=300");
  res.json(await bannerService.listActive(req.query.position));
});

export const create = asyncHandler(async (req, res) => {
  const banner = await bannerService.create(req.body, images(req));
  res.status(201).json({ success: true, msg: "Banner created successfully", message: "Banner created successfully", banner });
});

export const update = asyncHandler(async (req, res) => {
  const banner = await bannerService.update(req.params.id, req.body, images(req));
  res.json({ success: true, msg: "Banner updated successfully", message: "Banner updated successfully", banner });
});

export const remove = asyncHandler(async (req, res) => {
  await bannerService.remove(req.params.id);
  res.json({ success: true, msg: "Banner deleted successfully", message: "Banner deleted successfully" });
});

import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { videoService } from "./video.service.js";

export const getVideos = asyncHandler(async (_req, res) => {
  const videos = await videoService.listActive();
  sendSuccess(res, { data: videos, extra: { count: videos.length, videos } }); // `videos` kept for old pages
});

export const addVideo = asyncHandler(async (req, res) => {
  const video = await videoService.create(req.body);
  created(res, { message: "Video added successfully", data: video, extra: { video } });
});

export const deleteVideo = asyncHandler(async (req, res) => {
  await videoService.remove(req.params.id);
  sendSuccess(res, { message: "Video deleted successfully" });
});

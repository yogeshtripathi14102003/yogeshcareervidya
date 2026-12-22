import Video from "../../../models/Admin/Video.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { cache } from "../../common/services/cache.service.js";

const LIST_KEY = "videos:active";
const isYouTube = (u = "") => /(^|\.)youtube\.com|youtu\.be/i.test(u);

export const videoService = {
  listActive: () =>
    cache.wrap(LIST_KEY, 300, () => Video.find({ isActive: true }).sort({ createdAt: -1 }).lean()),

  async create(input) {
    const video = await Video.create({ ...input, videoType: isYouTube(input.youtubeUrl) ? "youtube" : "local" });
    await cache.invalidate(LIST_KEY);
    return video;
  },

  async remove(id) {
    const video = await Video.findByIdAndDelete(id).lean();
    if (!video) throw ApiError.notFound("Video not found");
    await cache.invalidate(LIST_KEY);
    return video;
  },
};

import router from "./video.routes.js";

export { videoService } from "./video.service.js";
export default { name: "video", basePath: "/api/v1/videos", router };

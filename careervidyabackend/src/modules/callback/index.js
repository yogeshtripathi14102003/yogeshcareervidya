// Module manifest — modules/index.js mounts `router` at `basePath`.
import router from "./callback.routes.js";

export { callbackService } from "./callback.service.js";
export default { name: "callback", basePath: "/api/v1/callback", router };

import router from "./application.routes.js";

export { applicationService } from "./application.service.js";
export default { name: "application", basePath: "/api/v1/resume", router };

import router from "./job.routes.js";

export { jobService } from "./job.service.js";
export default { name: "job", basePath: "/api/v1/addjob", router };

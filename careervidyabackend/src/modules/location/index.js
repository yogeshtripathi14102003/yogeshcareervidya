import router from "./location.routes.js";

export { locationService } from "./location.service.js";
// Paths: /api/v1/states, /api/v1/districts/:state, /api/v1/bulk-upload
export default { name: "location", basePath: "/api/v1", router };

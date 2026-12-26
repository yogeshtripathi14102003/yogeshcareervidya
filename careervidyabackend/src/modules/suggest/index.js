import router from "./suggest.routes.js";

export { suggestService } from "./suggest.service.js";
export default { name: "suggest", basePath: "/api/v1/suggest", router };

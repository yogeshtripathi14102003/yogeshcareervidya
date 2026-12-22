import router from "./visitor.routes.js";

export { visitorService } from "./visitor.service.js";
// Paths: /api/v1/track, /total, /unique, /daily, /visitor/:id
export default { name: "visitor", basePath: "/api/v1", router };

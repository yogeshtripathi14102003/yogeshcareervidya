import router from "./catalog.routes.js";

export * as catalogSync from "./catalog.sync.js";
export default { name: "catalog", basePath: "/api/v1/catalog", router };

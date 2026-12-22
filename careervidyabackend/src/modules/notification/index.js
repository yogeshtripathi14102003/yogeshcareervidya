import router from "./notification.routes.js";

export { notificationService } from "./notification.service.js";
export default { name: "notification", basePath: "/api/v1/notifications", router };

import router from "./otp.routes.js";

export { verifyVerificationToken } from "./otp.controller.js";
export default { name: "otp", basePath: "/api/v1/otp", router };

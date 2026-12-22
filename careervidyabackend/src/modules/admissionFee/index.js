import router from "./admissionFee.routes.js";

export { admissionFeeService } from "./admissionFee.service.js";
// "admissionfess" (sic) is the URL the frontend already uses.
export default { name: "admissionFee", basePath: "/api/v1/admissionfess", router };

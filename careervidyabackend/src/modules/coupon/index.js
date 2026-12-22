import router from "./coupon.routes.js";

export { couponService } from "./coupon.service.js";
export default { name: "coupon", basePath: "/api/v1/coupons", router };

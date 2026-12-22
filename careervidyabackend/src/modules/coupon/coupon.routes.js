import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { formLimiter } from "../../common/middlewares/rateLimit.middleware.js";
import * as ctrl from "./coupon.controller.js";
import * as v from "./coupon.validation.js";

const router = Router();
const byId = validate({ params: v.idParam });

// Public — website coupons page
router.get("/public", validate({ query: v.publicQuery }), ctrl.listPublic);
// Public — check one code (sign-up form autofill). formLimiter stops code guessing.
router.get("/lookup", formLimiter, validate({ query: v.lookupQuery }), ctrl.lookup);

// Logged-in users (checkout). formLimiter stops code guessing.
router.post("/validate", ...guards.authed, formLimiter, validate({ body: v.checkoutSchema }), ctrl.validate);
router.post("/apply", ...guards.authed, formLimiter, validate({ body: v.checkoutSchema }), ctrl.apply);
// Logged-in student — save a coupon on their profile from the coupons page.
router.post("/claim", ...guards.authed, formLimiter, validate({ body: v.claimSchema }), ctrl.claim);

// Admin (these were completely unprotected before)
router.post("/", ...guards.admin, validate({ body: v.createSchema }), ctrl.create);
router.get("/", ...guards.admin, validate({ query: v.listQuery }), ctrl.list);
router.get("/course/:courseId", ...guards.admin, validate({ params: v.courseParam }), ctrl.listByCourse);
router.get("/:id", ...guards.admin, byId, ctrl.getById);
router.patch("/:id", ...guards.admin, byId, validate({ body: v.updateSchema }), ctrl.update);
router.delete("/:id", ...guards.admin, byId, ctrl.remove);
router.patch("/:id/toggle", ...guards.admin, byId, ctrl.toggle);
router.get("/:id/usage", ...guards.admin, byId, validate({ query: v.pageQuery }), ctrl.usage);

export default router;

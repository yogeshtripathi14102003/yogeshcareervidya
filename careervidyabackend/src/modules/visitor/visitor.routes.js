import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { createLimiter } from "../../common/middlewares/rateLimit.middleware.js";
import * as ctrl from "./visitor.controller.js";
import * as v from "./visitor.validation.js";

const router = Router();
const trackLimiter = createLimiter({ name: "track", windowMs: 60 * 1000, max: 60, byUser: false, message: "Too many requests." });

router.post("/track", trackLimiter, validate({ body: v.trackSchema }), ctrl.track); // public beacon
router.get("/total", ...guards.admin, ctrl.total);
router.get("/unique", ...guards.admin, validate({ query: v.listQuery }), ctrl.unique);
router.get("/daily", ...guards.admin, ctrl.daily);
router.get("/visitor/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.getById);

export default router;

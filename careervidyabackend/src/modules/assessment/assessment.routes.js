import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { optionalAuth } from "../../common/middlewares/auth.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { formLimiter } from "../../common/middlewares/rateLimit.middleware.js";
import * as ctrl from "./assessment.controller.js";
import * as v from "./assessment.validation.js";

const router = Router();

// Admin first, so "/admin/…" is never read as a test slug.
router.get("/admin/list", ...guards.admin, ctrl.adminList);
router.get("/admin/attempts", ...guards.admin, validate({ query: v.attemptsQuery }), ctrl.attempts);
router.get("/admin/attempts/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.attemptDetail);
router.post("/admin", ...guards.admin, validate({ body: v.saveSchema }), ctrl.create);
router.get("/admin/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.adminGet);
router.put("/admin/:id", ...guards.admin, validate({ params: v.idParam, body: v.saveSchema }), ctrl.update);
router.delete("/admin/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.remove);

// The logged-in student's reports
router.get("/reports/mine", ...guards.authed, ctrl.mine);
router.get("/reports/:id", ...guards.authed, validate({ params: v.idParam }), ctrl.report);

// Public cards; taking a test needs login (unless the admin turned that off)
router.get("/", ctrl.list);
router.get("/:slug", optionalAuth, validate({ params: v.slugParam }), ctrl.take);
router.post("/:slug/submit", ...guards.authed, formLimiter, validate({ params: v.slugParam, body: v.submitSchema }), ctrl.submit);

export default router;

import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { formLimiter } from "../../common/middlewares/rateLimit.middleware.js";
import * as ctrl from "./suggest.controller.js";
import * as v from "./suggest.validation.js";

const router = Router();

// Public: the questionnaire. OTP is sent/verified by /api/v1/otp (purpose "lead");
// the submission must carry the verificationToken it returns.
router.get("/options", ctrl.options);
router.post("/", formLimiter, validate({ body: v.submitSchema }), ctrl.submit);
router.get("/result/:code", validate({ params: v.codeParam }), ctrl.result);

// Admin / CRM — contains student contact details.
router.get("/", ...guards.admin, validate({ query: v.listQuery }), ctrl.list);
router.get("/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.getOne);

export default router;

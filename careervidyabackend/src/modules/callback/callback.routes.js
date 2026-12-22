import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { formLimiter } from "../../common/middlewares/rateLimit.middleware.js";
import * as ctrl from "./callback.controller.js";
import * as v from "./callback.validation.js";

const router = Router();

// Public: website "Request a callback" / "Book counselling" forms.
router.post("/request", formLimiter, validate({ body: v.createCallbackSchema }), ctrl.createRequest);
router.post("/quick", formLimiter, validate({ body: v.quickCallbackSchema }), ctrl.createQuick);

// Admin only — these contain lead PII (name, phone, email, address).
router.get("/all", ...guards.admin, validate({ query: v.listQuerySchema }), ctrl.getAllRequests);
router.get("/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.getRequestById);
router.put("/:id", ...guards.admin, validate({ params: v.idParam, body: v.updateCallbackSchema }), ctrl.updateRequest);
router.patch("/:id/status", ...guards.admin, validate({ params: v.idParam, body: v.statusSchema }), ctrl.updateStatus);
router.patch("/:id", ...guards.admin, validate({ params: v.idParam, body: v.updateCallbackSchema }), ctrl.updateRequest);
router.delete("/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.deleteRequest);

export default router;

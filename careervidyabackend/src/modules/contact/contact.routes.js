import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { formLimiter } from "../../common/middlewares/rateLimit.middleware.js";
import * as ctrl from "./contact.controller.js";
import * as v from "./contact.validation.js";

const router = Router();

router.post("/", formLimiter, validate({ body: v.createSchema }), ctrl.create); // public — website query forms
router.get("/", ...guards.admin, ctrl.list);
router.delete("/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.remove);

export default router;

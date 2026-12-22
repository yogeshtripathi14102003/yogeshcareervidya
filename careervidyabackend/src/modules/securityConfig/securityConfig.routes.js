import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import * as ctrl from "./securityConfig.controller.js";
import * as v from "./securityConfig.validation.js";

const router = Router();

// Only the main admin may change the staff inactivity logout (subadmins are themselves subject to it).
router.get("/", ...guards.admin, ctrl.get);
router.put("/", ...guards.superAdmin, validate({ body: v.updateSchema }), ctrl.update);

export default router;

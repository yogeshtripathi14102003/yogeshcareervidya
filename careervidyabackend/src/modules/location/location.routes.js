import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import * as ctrl from "./location.controller.js";
import * as v from "./location.validation.js";

const router = Router();

// Public — state/district dropdowns on signup & apply forms
router.get("/states", ctrl.states);
router.get("/districts/:state", validate({ params: v.stateParam }), ctrl.districts);
router.post("/bulk-upload", ...guards.admin, validate({ body: v.bulkSchema }), ctrl.bulk);

export default router;

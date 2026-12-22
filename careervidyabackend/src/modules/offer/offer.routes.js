import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import * as ctrl from "./offer.controller.js";
import * as v from "./offer.validation.js";

const router = Router();

// Public — offers / subsidies / brochures shown to visitors
router.get("/", ctrl.list);
router.get("/type/:type", validate({ params: v.typeParam }), ctrl.listByType);
router.get("/:id", validate({ params: v.idParam }), ctrl.getById);

// Admin
router.post("/", ...guards.admin, validate({ body: v.createSchema }), ctrl.create);
router.put("/:id", ...guards.admin, validate({ params: v.idParam, body: v.updateSchema }), ctrl.update);
router.delete("/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.remove);

export default router;

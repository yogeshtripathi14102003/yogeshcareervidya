import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import * as ctrl from "./notification.controller.js";
import * as v from "./notification.validation.js";

const router = Router();

router.get("/", ctrl.list); // public — site notification bar
router.get("/:id", ...guards.staff, validate({ params: v.idParam }), ctrl.getById);
router.post("/", ...guards.admin, validate({ body: v.createSchema }), ctrl.create);
router.put("/:id", ...guards.admin, validate({ params: v.idParam, body: v.updateSchema }), ctrl.update);
router.delete("/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.remove);

export default router;

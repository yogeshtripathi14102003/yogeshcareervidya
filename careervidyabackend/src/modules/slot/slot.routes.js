import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { formLimiter } from "../../common/middlewares/rateLimit.middleware.js";
import * as ctrl from "./slot.controller.js";
import * as v from "./slot.validation.js";

const router = Router();
const byId = validate({ params: v.idParam });

// Public — counselling slot picker
router.get("/available", ctrl.listAvailable);
router.put("/book/:id", formLimiter, byId, validate({ body: v.bookSchema }), ctrl.book);

// Staff
router.post("/add", ...guards.staff, validate({ body: v.createSchema }), ctrl.create);
router.get("/admin/all", ...guards.staff, ctrl.listAll);
router.put("/admin/approve/:id", ...guards.staff, byId, validate({ body: v.approveSchema }), ctrl.approve);
router.put("/admin/reject/:id", ...guards.staff, byId, validate({ body: v.rejectSchema }), ctrl.reject);
router.put("/admin/update/:id", ...guards.staff, byId, validate({ body: v.updateSchema }), ctrl.update);
router.delete("/admin/delete/:id", ...guards.staff, byId, ctrl.remove);

export default router;

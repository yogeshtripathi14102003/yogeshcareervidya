import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import * as ctrl from "./admissionFee.controller.js";
import * as v from "./admissionFee.validation.js";

const router = Router();
const byId = validate({ params: v.idParam });

// Staff read (counselor dashboards); only admin/subadmin change fee structures.
router.get("/all", ...guards.staff, ctrl.list);
router.get("/:id", ...guards.staff, byId, ctrl.getById);
router.post("/add", ...guards.admin, validate({ body: v.createSchema }), ctrl.create);
router.post("/bulk-upload", ...guards.admin, ctrl.bulk); // rows validated one by one in the service
router.put("/update/:id", ...guards.admin, byId, validate({ body: v.updateSchema }), ctrl.update);
router.delete("/delete/:id", ...guards.admin, byId, ctrl.remove);

export default router;

import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import * as ctrl from "./job.controller.js";
import * as v from "./job.validation.js";

const router = Router();
const byJobId = validate({ params: v.jobIdParam });
const update = [...guards.admin, byJobId, validate({ body: v.updateSchema }), ctrl.update];

// Public — careers page
router.get("/", validate({ query: v.listQuery }), ctrl.list);
router.get("/:jobId", byJobId, ctrl.getOne);

// Admin
router.post("/", ...guards.admin, validate({ body: v.createSchema }), ctrl.create);
router.patch("/:jobId", ...update);
router.put("/:jobId", ...update); // the admin job page sends PUT (it used to 404)
router.delete("/:jobId", ...guards.admin, byJobId, ctrl.remove);

export default router;

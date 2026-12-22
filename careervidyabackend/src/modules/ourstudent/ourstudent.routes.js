import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { imageUpload } from "../../common/middlewares/upload.middleware.js";
import * as ctrl from "./ourstudent.controller.js";
import * as v from "./ourstudent.validation.js";

const router = Router();
const upload = imageUpload({ folder: "ourstudents", fields: ["image", "companyLogo"], maxFileSizeMB: 5 });

router.get("/", ctrl.list); // public — placed-students showcase

router.post("/", ...guards.admin, upload, validate({ body: v.createSchema }), ctrl.create);
router.put("/:id", ...guards.admin, validate({ params: v.idParam }), upload, validate({ body: v.updateSchema }), ctrl.update);
router.delete("/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.remove);

export default router;

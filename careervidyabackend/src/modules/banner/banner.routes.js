import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { imageUpload } from "../../common/middlewares/upload.middleware.js";
import * as ctrl from "./banner.controller.js";
import * as v from "./banner.validation.js";

const router = Router();
const upload = imageUpload({ folder: "banners", fields: ["desktopImage", "mobileImage"], maxFileSizeMB: 5 });

// Public — site sliders
router.get("/", ctrl.listAll);
router.get("/active", validate({ query: v.activeQuery }), ctrl.listActive);

// Admin
router.post("/", ...guards.admin, upload, validate({ body: v.createSchema }), ctrl.create);
router.put("/:id", ...guards.admin, validate({ params: v.idParam }), upload, validate({ body: v.updateSchema }), ctrl.update);
router.delete("/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.remove);

export default router;

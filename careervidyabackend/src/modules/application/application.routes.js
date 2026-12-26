import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { formLimiter } from "../../common/middlewares/rateLimit.middleware.js";
import { fileUpload } from "../../common/middlewares/upload.middleware.js";
import * as ctrl from "./application.controller.js";
import * as v from "./application.validation.js";

const router = Router();
const byId = validate({ params: v.idParam });
// resume: pdf/doc/docx; additionalDocument: pdf/doc/docx/jpg/png/webp (enforced in multer.js)
const upload = fileUpload({ folder: "applications", fields: ["resume", "additionalDocument"], maxFileSizeMB: 10 });

// Public — "Apply now". Rate limited BEFORE the upload so abusers can't fill Cloudinary.
router.post("/", formLimiter, upload, validate({ body: v.createSchema }), ctrl.create);

// Admin
router.get("/", ...guards.admin, ctrl.list);
router.get("/:id", ...guards.admin, byId, ctrl.getById);
router.get("/:id/file/:field", ...guards.admin, validate({ params: v.fileParams }), ctrl.file);
router.put("/:id", ...guards.admin, byId, upload, validate({ body: v.updateSchema }), ctrl.update);
router.patch("/:id/status", ...guards.admin, byId, validate({ body: v.statusSchema }), ctrl.setStatus);
router.delete("/:id", ...guards.admin, byId, ctrl.remove);

export default router;

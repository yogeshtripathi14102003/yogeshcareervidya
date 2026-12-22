import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import * as ctrl from "./report.controller.js";
import * as v from "./report.validation.js";

const router = Router();
const q = validate({ query: v.reportQuery });

router.get("/preview", ...guards.admin, q, ctrl.preview);
router.get("/export/spreadsheet", ...guards.admin, q, ctrl.spreadsheet); // ?format=xlsx|csv
router.get("/export/pdf", ...guards.admin, q, ctrl.pdf);

export default router;

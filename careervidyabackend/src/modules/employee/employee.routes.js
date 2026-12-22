import { Router } from "express";
import multer from "multer";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { ApiError } from "../../common/utils/ApiError.js";
import * as ctrl from "./employee.controller.js";
import * as v from "./employee.validation.js";

const router = Router();
const byId = validate({ params: v.idParam });

// Spreadsheet kept in memory (never written to disk), 5 MB max.
const sheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    ["xlsx", "xls", "csv"].includes(file.originalname.split(".").pop().toLowerCase())
      ? cb(null, true)
      : cb(ApiError.badRequest("Only .xlsx, .xls, .csv files allowed")),
}).single("file");
const sheetUpload = (req, res, next) =>
  sheet(req, res, (err) => next(err?.code === "LIMIT_FILE_SIZE" ? new ApiError(413, "File too large (max 5 MB)") : err));

router.use(...guards.superAdmin); // HR data: main admin only (unchanged)

router.get("/stats", ctrl.stats);
router.get("/alerts", validate({ query: v.alertsQuery }), ctrl.alerts);
router.post("/upload", sheetUpload, ctrl.upload);
router.get("/upload/template", ctrl.template);

router.get("/", validate({ query: v.listQuery }), ctrl.list);
router.post("/", validate({ body: v.createSchema }), ctrl.create);
router.get("/:id", byId, ctrl.getById);
router.put("/:id", byId, validate({ body: v.updateSchema }), ctrl.update);
router.delete("/:id", byId, ctrl.remove);
router.patch("/:id/toggle", byId, ctrl.toggle);

export default router;

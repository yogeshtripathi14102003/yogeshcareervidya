import express from "express";
import { authenticate as authMiddleware } from "../../common/middlewares/auth.middleware.js";
import { requireRole } from "../../common/middlewares/role.middleware.js";
import {
  createAdmission,
  getAdmissions,
  getAdmissionById,
  updateAdmission,
  deleteAdmission,
  verifyAdmission,
  getStatusByEmail,
} from "./admission.controller.js";

import createUploader from "../../../multer.js";
import { formLimiter } from "../../common/middlewares/rateLimit.middleware.js";

const router = express.Router();
const staff = [authMiddleware, requireRole(["admin", "subadmin", "counselor"])];

// Public form: identity scans only (pdf/jpg/png/webp), 5 MB each, 4 files max.
// Before: any file type (html/svg/exe) of any size could be pushed to Cloudinary.
const upload = createUploader({
  folder: "admissions",
  maxFileSizeMB: 5,
  maxFiles: 4,
  allowedTypes: ["pdf", "jpg", "jpeg", "png", "webp"],
});

/** 1. STATUS CHECK — must be logged in; controller enforces the caller can
 *  only look up their own email unless they're staff (admin/subadmin/counselor).
 */
router.get("/status", authMiddleware, getStatusByEmail);

/** 2. CREATE ADMISSION (Public — applicant submits the form) */
router.post(
  "/",
  formLimiter,
  upload.fields([
    { name: "aadhaarNumber", maxCount: 1 },
    { name: "panNumber", maxCount: 1 },
    { name: "photo", maxCount: 1 },
    { name: "signature", maxCount: 1 },
  ]),
  createAdmission
);

/** 3-5. Everything else touches applicant PII (Aadhaar/PAN) — staff only */
router.get("/", ...staff, getAdmissions);
router.get("/:id", ...staff, getAdmissionById);

router.put(
  "/:id",
  ...staff,
  upload.fields([
    { name: "aadhaarNumber", maxCount: 1 },
    { name: "panNumber", maxCount: 1 },
    { name: "photo", maxCount: 1 },
    { name: "signature", maxCount: 1 },
  ]),
  updateAdmission
);

router.delete("/:id", ...staff, deleteAdmission);
router.patch("/:id/verify", ...staff, verifyAdmission);

export default router;

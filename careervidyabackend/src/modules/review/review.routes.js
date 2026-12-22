import express from "express";
import { authenticate as authMiddleware } from "../../common/middlewares/auth.middleware.js";
import { requireRole } from "../../common/middlewares/role.middleware.js";
import { formLimiter } from "../../common/middlewares/rateLimit.middleware.js";
import {
  submitReview,
  getReviewsByCounsellor,
  submitUniversityReview,
  getReviewsByUniversity,
  submitCourseReview,
  getReviewsByCourse,
  adminDeleteReview,
} from "./review.controller.js";

const router = express.Router();

/* ---------- Counsellor reviews: guests + logged-in users ---------- */
router.post("/review", formLimiter, submitReview); // public — rate limited against review spam
router.get("/review/:id", getReviewsByCounsellor);

/* ---------- University reviews: LOGIN REQUIRED ---------- */
router.post("/review/university", authMiddleware, submitUniversityReview);
router.get("/review/university/:id", getReviewsByUniversity);

/* ---------- Course reviews (at a specific university): LOGIN REQUIRED ---------- */
router.post("/review/course", authMiddleware, submitCourseReview);
// universityId optional query param — see getReviewsByCourse
router.get("/review/course/:courseId", getReviewsByCourse);
router.get("/review/course/:courseId/:universityId", getReviewsByCourse);

/* ---------- Admin only ---------- */
router.delete(
  "/admin/review/:id",
  authMiddleware,
  requireRole(["admin", "subadmin"]),
  adminDeleteReview
);

export default router;

import express from "express";
import multer from "multer";
import * as ctrl from "./lead.controller.js";
import * as assignCtrl from "./assignmentConfig.controller.js";
import * as followUpCtrl from "./followUpAutomation.controller.js";
import { getLeadTimeline } from "./activityTimeline.controller.js";
import { authenticate as authMiddleware } from "../../common/middlewares/auth.middleware.js";
import { requireRole } from "../../common/middlewares/role.middleware.js";

const router = express.Router();
// Lead spreadsheet import (admin): kept in memory, 10 MB, spreadsheet types only.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    /\.(xlsx|xls|csv)$/i.test(file.originalname) ? cb(null, true) : cb(Object.assign(new Error("Only .xlsx, .xls or .csv files allowed"), { statusCode: 400 })),
});

// Internal CRM — leads/counselor-assignment data, never public
router.use(authMiddleware, requireRole(["admin", "subadmin", "counselor"]));
const adminOnly = requireRole(["admin", "subadmin"]);

/* ================== MODULE 5: SMART ASSIGNMENT — admin only ================== */
router.get("/assignment-config", adminOnly, assignCtrl.getConfig);
router.put("/assignment-config", adminOnly, assignCtrl.updateConfig);
router.post("/leads/bulk-auto-assign", adminOnly, ctrl.bulkAutoAssignUnassigned);
router.post("/leads/reassign-inactive", adminOnly, ctrl.reassignLeadsFromInactiveCounselors);

/* ================== MODULE 8: FOLLOW-UP AUTOMATION — admin only ================== */
router.get("/followup-config", adminOnly, followUpCtrl.getFollowUpConfig);
router.put("/followup-config", adminOnly, followUpCtrl.updateFollowUpConfig);
router.post("/followup-config/run-now", adminOnly, followUpCtrl.runFollowUpSweepNow);
router.get("/automation-logs", adminOnly, followUpCtrl.getAutomationLogs);

/* ================== MODULE 11: AI LEAD SCORING (static) ================== */
router.get("/leads/score-breakdown", ctrl.getScoreBreakdown);
router.post("/leads/rescore-all", adminOnly, ctrl.rescoreAllLeads);

/* ================== LEADS — STATIC ROUTES (hamesha /leads/:id se PEHLE) ================== */
router.get("/daily-report", ctrl.getCounselorDailyReport);
router.get("/leads/analytics", ctrl.getLeadAnalytics);
router.get("/leads/status-summary", adminOnly, ctrl.getLeadStatusSummary); // NEW
router.get("/leads/daily-summary", adminOnly, ctrl.getDailyAssignedSummary); // NEW
router.post("/leads/upload", adminOnly, upload.single("file"), ctrl.uploadLeads);
router.post("/leads/assign-selected", adminOnly, ctrl.assignSelectedLeads);
router.post("/leads/transfer", adminOnly, ctrl.transferLeads);
router.delete("/leads/bulk-delete", adminOnly, ctrl.bulkDeleteLeads);
router.delete("/leads/by-counselor", adminOnly, ctrl.deleteCounselorLeads); // NEW

/* ================== LEADS ================== */
router.get("/leads", ctrl.getLeads);
router.post("/leads", ctrl.createLead);

/* ================== DYNAMIC ROUTES (/leads/:id...) — SABSE LAST ================== */
router.post("/leads/:id/auto-assign", adminOnly, ctrl.autoAssignSingleLead);
router.get("/leads/:id/score-detail", ctrl.getLeadScoreDetail);
router.get("/leads/:id/timeline", getLeadTimeline);
router.get("/leads/:id", ctrl.getLead);
router.put("/leads/:id", ctrl.updateLead);
router.delete("/leads/:id", adminOnly, ctrl.deleteLead);

/* ================== COUNSELOR DASHBOARD ================== */
router.get("/counselor-leads", ctrl.getLeadsByCounselorId);

export default router;
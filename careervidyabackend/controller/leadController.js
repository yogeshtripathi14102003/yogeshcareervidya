

//   import Lead from "../models/counselor/Lead.js";
//   import Counselor from "../models/counselor/Counselor.js";
//   import XLSX from "xlsx";
//   import mongoose from "mongoose";
//   import { getViewableCounselorIds } from "../utilities/teamScope.js";
//   import { ADMITTED_STATUS, LOST_STATUSES } from "../constant/leadStatus.js";
//   import { autoAssignLead, getAssignmentConfig } from "../utilities/leadAssignmentEngine.js";
//   import { notifyCounselor } from "../utilities/notifyCounselor.js";
//   import { recalculateLeadScore, recalculateAllOpenLeadScores } from "../utilities/leadScoringEngine.js";
//   import { getTierFromScore, TIER_LABELS } from "../constant/leadScoring.js";

//   /* =====================================================
//     LEADS
//   ===================================================== */

//   export const getLeads = async (req, res) => {
//     try {
//       const {
//         page = 1,
//         limit,
//         searchTerm,
//         status,
//         fromDate,
//         toDate,
//         counselorId,
//         unassignedOnly,
//         date, // ✅ NEW: LeadsPage dashboard ke liye IST date filter
//       } = req.query;

//       let query = {};

//       if (status) query.status = status;

//       // SECURITY: a counselor (or Team Lead) can only ever see their own
//       // scope. This used to trust a client-supplied counselorId (or, if
//       // omitted, return every lead in the system) with no check at all.
//       const viewableIds = await getViewableCounselorIds(req.user);
//       if (viewableIds === null) {
//         // admin/subadmin — unrestricted, but honor an explicit filter if given
//         if (counselorId) query.assignedTo = counselorId;
//         if (unassignedOnly === "true") query.assignedTo = { $exists: false };
//       } else {
//         query.assignedTo = { $in: viewableIds.map((id) => new mongoose.Types.ObjectId(id)) };
//       }

//       if (searchTerm) {
//         query.$or = [
//           { name: { $regex: searchTerm, $options: "i" } },
//           { phone: { $regex: searchTerm, $options: "i" } },
//           { city: { $regex: searchTerm, $options: "i" } },
//         ];
//       }

//       // ✅ LeadsPage dashboard: date param se updatedAt filter (IST → UTC convert)
//       // Example: "2025-05-25" → start: 2025-05-24T18:30:00Z, end: 2025-05-25T18:29:59Z
//       if (date) {
//         const startIST = new Date(`${date}T00:00:00+05:30`); // IST din ki shuruat
//         const endIST = new Date(`${date}T23:59:59.999+05:30`); // IST din ka ant
//         query.updatedAt = { $gte: startIST, $lte: endIST };
//       }

//       // ✅ Agar date nahi aaya toh purana fromDate/toDate createdAt filter chalega
//   // Yeh createdAt pe hona chahiye daily assignment ke liye
//   if (!date && (fromDate || toDate)) {
//     query.createdAt = {};  // ✅ createdAt — assignment date
//     if (fromDate) query.createdAt.$gte = new Date(`${fromDate}T00:00:00+05:30`);
//     if (toDate)   query.createdAt.$lte = new Date(`${toDate}T23:59:59.999+05:30`);
//   }

//       let leadsQuery = Lead.find(query)
//         .populate("assignedTo", "name email")
//         .sort({ updatedAt: -1 }); // ✅ updatedAt se sort — latest updated pehle

//       if (limit !== "all") {
//         const pageSize = parseInt(limit) || 40;
//         const skip = (parseInt(page) - 1) * pageSize;
//         leadsQuery = leadsQuery.skip(skip).limit(pageSize);
//       }

//       const [leads, total, statusStats] = await Promise.all([
//         leadsQuery.lean(),
//         Lead.countDocuments(query),
//         Lead.aggregate([
//           { $match: query },
//           { $group: { _id: "$status", count: { $sum: 1 } } },
//         ]),
//       ]);

//       const finalLimit =
//         limit === "all" ? total : parseInt(limit) || 40;

//       res.json({
//         success: true,
//         total,
//         data: leads,
//         stats: statusStats,
//         totalPages: Math.ceil(total / finalLimit) || 1,
//         currentPage: parseInt(page),
//       });
//     } catch (err) {
//       res
//         .status(500)
//         .json({ success: false, message: "Error fetching leads: " + err.message });
//     }
//   };

//   export const getLead = async (req, res) => {
//     try {
//       if (!req.user || !req.user._id) {
//         return res
//           .status(401)
//           .json({ success: false, message: "User not authenticated" });
//       }

//       const lead = await Lead.findById(req.params.id).lean();

//       if (!lead) {
//         return res.status(404).json({ success: false, message: "Lead not found" });
//       }

//       const viewableIds = await getViewableCounselorIds(req.user);
//       if (viewableIds !== null && !viewableIds.includes(String(lead.assignedTo))) {
//         return res.status(403).json({ success: false, message: "Access denied" });
//       }

//       return res.json({ success: true, data: lead });
//     } catch (err) {
//       console.error("Error in getLead:", err);
//       res.status(500).json({ success: false, message: "Server Error: " + err.message });
//     }
//   };

//   const VALID_SOURCES = ["Website Inquiry", "Website Registration", "Manual Upload", "Imported Lead", "Referral", "Campaign", "Other"];

//   export const createLead = async (req, res) => {
//     try {
//       const source = VALID_SOURCES.includes(req.body.source) ? req.body.source : "Manual Upload";
//       let assignedTo = req.body.assignedTo || null;
//       let assignedToName = req.body.assignedToName || "";

//       // Module 5: Smart Lead Assignment — if the caller didn't explicitly
//       // pick a counselor, let the configured strategy choose one.
//       if (!assignedTo) {
//         const config = await getAssignmentConfig();
//         if (config.autoAssignOnCreate) {
//           const assignment = await autoAssignLead({
//             state: req.body.state,
//             city: req.body.city,
//             course: req.body.course,
//             universityName: req.body.universityName,
//             leadScore: 0,
//           });
//           if (assignment) {
//             assignedTo = assignment.counselorId;
//             assignedToName = assignment.counselorName;
//           }
//         }
//       }

//       const lead = await Lead.create({
//         name: req.body.name,
//         phone: req.body.phone,
//         email: req.body.email,
//         course: req.body.course,
//         city: req.body.city,
//         state: req.body.state,

//         referralName: req.body.referralName,
//         studentName: req.body.studentName,
//         referralMobile: req.body.referralMobile,
//         branch: req.body.branch,
//         universityName: req.body.universityName,

//         remark: req.body.remark,
//         action: req.body.action,

//         followUpDate: req.body.followUpDate,
//         reminderDate: req.body.reminderDate,
//         reminderTime: req.body.reminderTime,

//         followUpHistory: req.body.followUpHistory || [],

//         source,
//         assignedTo,
//         assignedToName,
//         assignedAt: assignedTo ? new Date() : null, // Module 4: Assigned Time
//       });

//       if (assignedTo) {
//         notifyCounselor(assignedTo, {
//           type: "lead_assigned",
//           title: "New Lead Assigned",
//           message: `${lead.name || "A new lead"}${lead.course ? ` (${lead.course})` : ""} has been assigned to you.`,
//           lead: lead._id,
//         });
//       }

//       res.json({ success: true, data: lead });
//     } catch (err) {
//       res.status(500).json({ success: false, message: err.message });
//     }
//   };

//   export const updateLead = async (req, res) => {
//     try {
//       const existing = await Lead.findById(req.params.id);
//       if (!existing) {
//         return res.status(404).json({ success: false, message: "Lead not found" });
//       }

//       // Never let the generic update path be used to directly overwrite
//       // server-computed analytics fields from the client.
//       const updates = { ...req.body };
//       delete updates.leadScore;
//       delete updates.firstResponseAt;
//       delete updates.assignedAt;
//       delete updates.resolvedAt;
//       delete updates.firedAutomationSteps;

//       const now = new Date();
//       const isCounselorAction = "status" in updates || "remark" in updates || "action" in updates;

//       // Module 4: First Response Time — the first time a counselor actually
//       // touches this lead (status/remark/action change) after it was created.
//       if (isCounselorAction && !existing.firstResponseAt) {
//         updates.firstResponseAt = now;
//       }

//       // Module 4: Last Follow-up — bump whenever a follow-up-shaped update lands.
//       if (isCounselorAction) {
//         updates.lastFollowUpAt = now;
//         updates.firedAutomationSteps = []; // Module 8: staleness clock restarts
//       }

//       // Module 4: Lost Reason — captured automatically when status moves
//       // into one of the "lost" buckets; cleared if the lead is re-engaged.
//       if ("status" in updates) {
//         if (LOST_STATUSES.includes(updates.status) && existing.status !== updates.status) {
//           updates.lostReason = updates.remark?.trim() ? updates.remark : updates.status;
//         } else if (!LOST_STATUSES.includes(updates.status)) {
//           updates.lostReason = null;
//         }

//         // Module 9: Resolution Time — stamp the moment a lead first lands
//         // on a terminal status (won/lost); clear it if reopened.
//         const isTerminal = updates.status === ADMITTED_STATUS || LOST_STATUSES.includes(updates.status);
//         if (isTerminal && existing.status !== updates.status && !existing.resolvedAt) {
//           updates.resolvedAt = now;
//         } else if (!isTerminal) {
//           updates.resolvedAt = null;
//         }
//       }

//       // If this update is (re)assigning the lead, stamp the assignment time.
//       let reassignedTo = null;
//       if ("assignedTo" in updates && String(updates.assignedTo || "") !== String(existing.assignedTo || "")) {
//         updates.assignedAt = now;
//         reassignedTo = updates.assignedTo;
//       }

//       const updated = await Lead.findByIdAndUpdate(
//         req.params.id,
//         { $set: updates },
//         { new: true, runValidators: true }
//       );

//       if (reassignedTo) {
//         notifyCounselor(reassignedTo, {
//           type: "lead_assigned",
//           title: "New Lead Assigned",
//           message: `${updated.name || "A lead"}${updated.course ? ` (${updated.course})` : ""} has been assigned to you.`,
//           lead: updated._id,
//         });
//       }

//       res.json({ success: true, data: updated });
//     } catch (err) {
//       res.status(500).json({ success: false, message: err.message });
//     }
//   };

//   export const deleteLead = async (req, res) => {
//     try {
//       await Lead.findByIdAndDelete(req.params.id);
//       res.json({ success: true, message: "Lead deleted" });
//     } catch (err) {
//       res.status(500).json({ success: false, message: err.message });
//     }
//   };

//   export const bulkDeleteLeads = async (req, res) => {
//     try {
//       const { status, counselorId } = req.query;

//       if (!status || !counselorId) {
//         return res.status(400).json({
//           success: false,
//           message: "Status and Counselor ID are required",
//         });
//       }

//       const result = await Lead.deleteMany({
//         status: status,
//         assignedTo: counselorId,
//       });

//       res.json({
//         success: true,
//         message: `${result.deletedCount} leads deleted successfully`,
//       });
//     } catch (err) {
//       res.status(500).json({ success: false, message: err.message });
//     }
//   };

//   /* =====================================================
//     UPLOAD EXCEL (Updated with new fields)
//   ===================================================== */

//   export const uploadLeads = async (req, res) => {
//     try {
//       if (!req.file) {
//         return res
//           .status(400)
//           .json({ success: false, message: "File required" });
//       }

//       const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
//       const sheet = XLSX.utils.sheet_to_json(
//         workbook.Sheets[workbook.SheetNames[0]]
//       );

//       const normalizeRow = (row) => {
//         const out = {};
//         for (const key of Object.keys(row)) {
//           out[key.trim().toLowerCase().replace(/\s+/g, "")] = row[key];
//         }
//         return out;
//       };

//       const get = (row, ...variants) => {
//         for (const v of variants) {
//           const key = v.trim().toLowerCase().replace(/\s+/g, "");
//           if (
//             row[key] !== undefined &&
//             row[key] !== null &&
//             String(row[key]).trim() !== ""
//           ) {
//             return String(row[key]).trim();
//           }
//         }
//         return "";
//       };

//       const batchSource = VALID_SOURCES.includes(req.body?.source) ? req.body.source : null;

//       const leads = sheet
//         .map((rawRow) => {
//           const l = normalizeRow(rawRow);
//           const rowSource = get(l, "source", "leadsource", "lead source");
//           return {
//             name: get(l, "name", "fullname", "full name", "studentname", "student name"),
//             phone: get(l, "phone", "phoneno", "phone no", "mobile", "mobileno", "mobile no", "contact", "contactno"),
//             email: get(l, "email", "emailid", "email id", "email address"),
//             course: get(l, "course", "program", "programme", "stream"),
//             city: get(l, "city", "location", "address", "district"),
//             state: get(l, "state", "region"),
//             referralName: get(l, "referralname", "referral name", "referral", "referredby", "referred by"),
//             studentName: get(l, "studentname", "student name", "student"),
//             referralMobile: get(l, "referralmobile", "referral mobile", "referralphone", "referral phone"),
//             branch: get(l, "branch", "centre", "center"),
//             universityName: get(l, "universityname", "university name", "university", "college", "collegename", "college name"),
//             remark: get(l, "remark", "remarks", "note", "notes", "comment", "comments"),
//             action: get(l, "action", "actions", "nextstep", "next step"),
//             status: "New",
//             source: VALID_SOURCES.includes(rowSource) ? rowSource : batchSource || "Imported Lead",
//           };
//         })
//         .filter((l) => l.phone && l.phone.length >= 6);

//       if (!leads.length) {
//         return res.status(400).json({
//           success: false,
//           message:
//             "No valid leads found. Check that your Excel has a 'phone' column with data.",
//         });
//       }

//       // Manual/bulk uploads must NEVER be swept into automatic assignment
//       // just because the global autoAssignOnCreate setting is on for real
//       // website leads — that setting governs Website Inquiry/Registration
//       // leads only. A bulk upload only gets auto-assigned if the admin
//       // explicitly opts in for *this* upload.
//       const explicitAutoAssign = req.body?.autoAssign === "true" || req.body?.autoAssign === true;

//       if (explicitAutoAssign) {
//         // Sequential on purpose — each pick needs to see the effect of the
//         // previous one for round-robin/workload distribution to work
//         // correctly across the batch, not just per-lead.
//         const assignedCountByCounselor = {};
//         for (const lead of leads) {
//           const assignment = await autoAssignLead(lead);
//           if (assignment) {
//             lead.assignedTo = assignment.counselorId;
//             lead.assignedToName = assignment.counselorName;
//             lead.assignedAt = new Date();
//             assignedCountByCounselor[assignment.counselorId] =
//               (assignedCountByCounselor[assignment.counselorId] || 0) + 1;
//           }
//         }

//         const inserted = await Lead.insertMany(leads, { ordered: false });

//         Object.entries(assignedCountByCounselor).forEach(([counselorId, count]) => {
//           notifyCounselor(counselorId, {
//             type: "lead_assigned",
//             title: "New Leads Assigned",
//             message: `${count} new lead${count > 1 ? "s" : ""} from a bulk upload ${count > 1 ? "have" : "has"} been assigned to you.`,
//             meta: { count },
//           });
//         });

//         return res.json({
//           success: true,
//           total: inserted.length,
//           skipped: leads.length - inserted.length,
//         });
//       }

//       const inserted = await Lead.insertMany(leads, { ordered: false });
//       res.json({
//         success: true,
//         total: inserted.length,
//         skipped: leads.length - inserted.length,
//       });
//     } catch (err) {
//       if (err.name === "BulkWriteError") {
//         return res.json({
//           success: true,
//           total: err.result?.nInserted || 0,
//           message: `Inserted with some duplicates skipped`,
//         });
//       }
//       res.status(500).json({ success: false, message: err.message });
//     }
//   };

//   /* =====================================================
//     ASSIGN LEADS
//   ===================================================== */

//   export const assignSelectedLeads = async (req, res) => {
//     try {
//       const { leadIds, assignments } = req.body;

//       if (!leadIds?.length || !assignments) {
//         return res.status(400).json({
//           success: false,
//           message: "leadIds & assignments required",
//         });
//       }

//       let shuffled = [...leadIds].sort(() => Math.random() - 0.5);

//       for (const [counselorId, count] of Object.entries(assignments)) {
//         if (!count || count <= 0) continue;

//         const counselor = await Counselor.findById(counselorId);
//         if (!counselor) continue;

//         const selected = shuffled.splice(0, count);
//         if (!selected.length) break;

//         await Lead.updateMany(
//           { _id: { $in: selected }, assignedTo: null },
//           {
//             $set: {
//               assignedTo: counselor._id,
//               assignedToName: counselor.name,
//               assignedAt: new Date(), // Module 4: Assigned Time
//             },
//           }
//         );

//         if (selected.length > 0) {
//           notifyCounselor(counselor._id, {
//             type: "lead_assigned",
//             title: "New Leads Assigned",
//             message: `${selected.length} new lead${selected.length > 1 ? "s" : ""} ${selected.length > 1 ? "have" : "has"} been assigned to you.`,
//             meta: { count: selected.length },
//           });
//         }
//       }

//       const today = new Date();
//       today.setHours(0, 0, 0, 0);
//       const todayAssigned = await Lead.countDocuments({
//         assignedTo: { $ne: null },
//         updatedAt: { $gte: today },
//       });

//       res.json({
//         success: true,
//         message: "Leads assigned successfully",
//         todayAssigned,
//       });
//     } catch (err) {
//       res.status(500).json({ success: false, message: err.message });
//     }
//   };



// //   export const getLeadsByCounselorId = async (req, res) => {
// //   try {
// //     const {
// //       id,
// //       page = 1,
// //       limit = 30,
// //       searchTerm,
// //       status,
// //       fromDate,
// //       toDate,
// //     } = req.query;

// //     if (!id)
// //       return res
// //         .status(400)
// //         .json({ success: false, message: "Counselor ID is required" });

// //     const skip = (parseInt(page) - 1) * parseInt(limit);
// //     let query = { assignedTo: id };

// //     if (status) query.status = status;
// //     if (searchTerm) {
// //       query.$or = [
// //         { name: { $regex: searchTerm, $options: "i" } },
// //         { phone: { $regex: searchTerm, $options: "i" } },
// //         { city: { $regex: searchTerm, $options: "i" } },
// //       ];
// //     }

// //     if (fromDate || toDate) {
// //       query.createdAt = {};
// //       if (fromDate) query.createdAt.$gte = new Date(`${fromDate}T00:00:00+05:30`);
// //       if (toDate)   query.createdAt.$lte = new Date(`${toDate}T23:59:59.999+05:30`);
// //     }

// //     // ── Aaj ki shuruat (IST midnight → UTC) ──
// //     const todayStart = new Date();
// //     todayStart.setHours(0, 0, 0, 0); // server local time se, ya neeche IST hardcode

// //     // IST ke liye safe version:
// //     const nowIST = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
// //     const todayIST = new Date(nowIST);
// //     todayIST.setHours(0, 0, 0, 0);
// //     // IST midnight ko UTC mein convert
// //     const todayStartUTC = new Date(todayIST.getTime() - (5.5 * 60 * 60 * 1000));

// //     const [leads, total, statusStats, todayStats] = await Promise.all([
// //       Lead.find(query)
// //         .sort({ createdAt: -1 })
// //         .skip(limit === "all" ? 0 : skip)
// //         .limit(limit === "all" ? 0 : parseInt(limit))
// //         .lean(),
// //       Lead.countDocuments(query),

// //       // Overall status counts (sabke liye, filter ignore karke counselor ke saare leads)
// //       Lead.aggregate([
// //         { $match: { assignedTo: new mongoose.Types.ObjectId(id) } },
// //         { $group: { _id: "$status", count: { $sum: 1 } } },
// //       ]),

// //       // ── AAJ ke status changes (updatedAt >= aaj IST midnight) ──
// //       Lead.aggregate([
// //         {
// //           $match: {
// //             assignedTo: new mongoose.Types.ObjectId(id),
// //             updatedAt: { $gte: todayStartUTC },
// //           },
// //         },
// //         { $group: { _id: "$status", count: { $sum: 1 } } },
// //       ]),
// //     ]);

// //     res.json({
// //       success: true,
// //       total,
// //       data: leads,
// //       stats: statusStats,
// //       todayStats,           // ← Frontend ko yeh chahiye tha
// //       totalPages: Math.ceil(total / (limit === "all" ? total : parseInt(limit))) || 1,
// //       currentPage: parseInt(page),
// //     });
// //   } catch (err) {
// //     console.error("Error in getLeadsByCounselorId:", err);
// //     res
// //       .status(500)
// //       .json({ success: false, message: "Backend Error: " + err.message });
// //   }
// // };

// export const getLeadsByCounselorId = async (req, res) => {
//   try {
//     const {
//       page = 1,
//       limit = 30,
//       searchTerm,
//       status,
//       fromDate,
//       toDate,
//     } = req.query;

//     const isStaffAdmin = ["admin", "subadmin"].includes(req.user?.role);
//     // SECURITY: a counselor can only ever request their own leads (or, if
//     // they're a Team Lead, a team member's leads). This used to trust a
//     // client-supplied `id` query param with no check at all, so any
//     // counselor could pass another counselor's id and see their entire
//     // lead list.
//     let id;
//     if (isStaffAdmin) {
//       id = req.query.id;
//     } else {
//       const viewableIds = await getViewableCounselorIds(req.user);
//       const requestedId = req.query.id ? String(req.query.id) : String(req.user._id);
//       if (!viewableIds.includes(requestedId)) {
//         return res.status(403).json({ success: false, message: "Access denied" });
//       }
//       id = requestedId;
//     }

//     if (!id)
//       return res
//         .status(400)
//         .json({ success: false, message: "Counselor ID is required" });

//     const skip = (parseInt(page) - 1) * parseInt(limit);
//     let query = { assignedTo: id };

//     if (status) query.status = status;

//     // ── Escape regex special chars to prevent invalid-regex crashes ──
//     const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

//     if (searchTerm) {
//       const safeSearchTerm = escapeRegex(searchTerm.trim());
//       query.$or = [
//         { name: { $regex: safeSearchTerm, $options: "i" } },
//         { phone: { $regex: safeSearchTerm, $options: "i" } },
//         { city: { $regex: safeSearchTerm, $options: "i" } },
//       ];
//     }

//     if (fromDate || toDate) {
//       query.createdAt = {};
//       if (fromDate) query.createdAt.$gte = new Date(`${fromDate}T00:00:00+05:30`);
//       if (toDate)   query.createdAt.$lte = new Date(`${toDate}T23:59:59.999+05:30`);
//     }

//     // ── Aaj ki shuruat (IST midnight → UTC) ──
//     const nowIST = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
//     const todayIST = new Date(nowIST);
//     todayIST.setHours(0, 0, 0, 0);
//     // IST midnight ko UTC mein convert
//     const todayStartUTC = new Date(todayIST.getTime() - (5.5 * 60 * 60 * 1000));

//     const [leads, total, statusStats, todayStats] = await Promise.all([
//       Lead.find(query)
//         .sort({ createdAt: -1 })
//         .skip(limit === "all" ? 0 : skip)
//         .limit(limit === "all" ? 0 : parseInt(limit))
//         .lean(),
//       Lead.countDocuments(query),

//       // Overall status counts (sabke liye, filter ignore karke counselor ke saare leads)
//       Lead.aggregate([
//         { $match: { assignedTo: new mongoose.Types.ObjectId(id) } },
//         { $group: { _id: "$status", count: { $sum: 1 } } },
//       ]),

//       // ── AAJ ke status changes (updatedAt >= aaj IST midnight) ──
//       Lead.aggregate([
//         {
//           $match: {
//             assignedTo: new mongoose.Types.ObjectId(id),
//             updatedAt: { $gte: todayStartUTC },
//           },
//         },
//         { $group: { _id: "$status", count: { $sum: 1 } } },
//       ]),
//     ]);

//     res.json({
//       success: true,
//       total,
//       data: leads,
//       stats: statusStats,
//       todayStats,           // ← Frontend ko yeh chahiye tha
//       totalPages: Math.ceil(total / (limit === "all" ? total : parseInt(limit))) || 1,
//       currentPage: parseInt(page),
//     });
//   } catch (err) {
//     console.error("Error in getLeadsByCounselorId:", err);
//     res
//       .status(500)
//       .json({ success: false, message: "Backend Error: " + err.message });
//   }
// };

// /* =====================================================
//    🔥 NEW: COUNSELOR DAILY REMARKS & ACTIONS REPORT
//    (Pata chalega ki kal kis counselor ne kitne remark change kiye)
// ===================================================== */
// export const getCounselorDailyReport = async (req, res) => {
//   try {
//     const { counselorId, targetDate } = req.query; // targetDate format: "2026-06-10" (Kal ki date)

//     if (!counselorId || !targetDate) {
//       return res.status(400).json({
//         success: false,
//         message: "Counselor ID and targetDate (YYYY-MM-DD) are required",
//       });
//     }

//     // ─── IST Midnight to Next Day Midnight Range Calculation ───
//     const startIST = new Date(`${targetDate}T00:00:00+05:30`);
//     const endIST = new Date(`${targetDate}T23:59:59.999+05:30`);

//     // MongoDB Aggregation Pipeline: Yeh database level par history ko filter karega
//     const report = await Lead.aggregate([
//       {
//         $match: {
//           assignedTo: new mongoose.Types.ObjectId(counselorId),
//           // Unhi leads ko uthao jinki history mein targetDate ka koi record ho
//           "followUpHistory.date": { $gte: startIST, $lte: endIST }
//         }
//       },
//       {
//         // followUpHistory array ko rows mein todne ke liye taaki filtration sahi ho
//         $unwind: "$followUpHistory"
//       },
//       {
//         $match: {
//           // Sirf wahi history entries match karo jo us din ki hain
//           "followUpHistory.date": { $gte: startIST, $lte: endIST }
//         }
//       },
//       {
//         // Wapas data ko group karke clean format mein lane ke liye
//         $project: {
//           _id: 1,
//           leadName: "$name",
//           leadPhone: "$phone",
//           course: "$course",
//           city: "$city",
//           remarkAtThatTime: "$followUpHistory.remark",
//           statusAtThatTime: "$followUpHistory.status",
//           changedAt: "$followUpHistory.date"
//         }
//       },
//       {
//         // Latest changes pehle dikhein
//         $sort: { changedAt: -1 }
//       }
//     ]);

//     res.json({
//       success: true,
//       date: targetDate,
//       counselorId,
//       totalRemarksChanged: report.length, // 🔥 Kal kul kitne remarks change hue uski ginti
//       data: report // 🔥 Un saare leads aur remarks ki list
//     });

//   } catch (err) {
//     res.status(500).json({ 
//       success: false, 
//       message: "Error generating daily report: " + err.message 
//     });
//   }
// };


// /* =====================================================
//    🔥 NEW: TRANSFER LEADS (Counselor A → Counselor B)
//    - Day-wise (targetDate) ya Month-wise (month + year)
//    - Status-wise filter (optional)
//    - Count-wise limit (optional — kitni leads transfer karni hain)
//    - Response mein status-wise breakdown milega (kitni-kitni
//      leads kis status ki transfer hui)
// ===================================================== */

// export const transferLeads = async (req, res) => {
//   try {
//     const {
//       fromCounselorId,   // required: jis counselor se leads hatani hain
//       toCounselorId,     // required: jis counselor ko leads deni hain
//       status,            // optional: specific status ki leads (e.g. "Interested")
//       targetDate,        // optional: "2026-06-10"  → sirf isi din ki leads
//       month,             // optional: 1-12 → pure month ki leads (year ke saath use karo)
//       year,              // optional: "2026" → month ke saath required
//       count,             // optional: kitni leads transfer karni hain (na diya to sab)
//       dateField = "createdAt", // optional: "createdAt" ya "updatedAt" pe filter karna ho
//     } = req.body;

//     // ── Basic validation ──
//     if (!fromCounselorId || !toCounselorId) {
//       return res.status(400).json({
//         success: false,
//         message: "fromCounselorId and toCounselorId are required",
//       });
//     }

//     if (fromCounselorId === toCounselorId) {
//       return res.status(400).json({
//         success: false,
//         message: "fromCounselorId and toCounselorId cannot be the same",
//       });
//     }

//     if (!targetDate && !(month && year)) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "Provide either targetDate (day-wise) OR month & year (month-wise)",
//       });
//     }

//     const toCounselor = await Counselor.findById(toCounselorId);
//     if (!toCounselor) {
//       return res.status(404).json({
//         success: false,
//         message: "Target counselor (toCounselorId) not found",
//       });
//     }

//     // ── Date range calculation (IST aware, same pattern as rest of file) ──
//     let startIST, endIST;

//     if (targetDate) {
//       // Day-wise: ek specific din
//       startIST = new Date(`${targetDate}T00:00:00+05:30`);
//       endIST = new Date(`${targetDate}T23:59:59.999+05:30`);
//     } else {
//       // Month-wise: pure month ka range
//       const m = parseInt(month);
//       const y = parseInt(year);

//       if (m < 1 || m > 12) {
//         return res.status(400).json({
//           success: false,
//           message: "month must be between 1 and 12",
//         });
//       }

//       const mm = String(m).padStart(2, "0");
//       // Month ka pehla din
//       startIST = new Date(`${y}-${mm}-01T00:00:00+05:30`);
//       // Month ka aakhri din: agle month ke pehle din se 1ms pehle
//       const nextMonth = m === 12 ? 1 : m + 1;
//       const nextYear = m === 12 ? y + 1 : y;
//       const nmm = String(nextMonth).padStart(2, "0");
//       endIST = new Date(
//         new Date(`${nextYear}-${nmm}-01T00:00:00+05:30`).getTime() - 1
//       );
//     }

//     // ── Build base query ──
//     let query = {
//       assignedTo: fromCounselorId,
//       [dateField]: { $gte: startIST, $lte: endIST },
//     };

//     if (status) {
//       query.status = status;
//     }

//     // ── Find matching leads (sorted oldest-first by default) ──
//     let leadsQuery = Lead.find(query).sort({ [dateField]: 1 });

//     const parsedCount = parseInt(count);
//     if (count && parsedCount > 0) {
//       leadsQuery = leadsQuery.limit(parsedCount);
//     }

//     const matchedLeads = await leadsQuery.select("_id status").lean();

//     if (!matchedLeads.length) {
//       return res.json({
//         success: true,
//         message: "No matching leads found to transfer",
//         totalTransferred: 0,
//         statusBreakdown: [],
//       });
//     }

//     const leadIds = matchedLeads.map((l) => l._id);

//     // ── Perform transfer ──
//     await Lead.updateMany(
//       { _id: { $in: leadIds } },
//       {
//         $set: {
//           assignedTo: toCounselor._id,
//           assignedToName: toCounselor.name,
//           assignedAt: new Date(), // Module 4: Assigned Time
//         },
//       }
//     );

//     if (leadIds.length > 0) {
//       notifyCounselor(toCounselor._id, {
//         type: "lead_assigned",
//         title: "Leads Transferred To You",
//         message: `${leadIds.length} lead${leadIds.length > 1 ? "s" : ""} ${leadIds.length > 1 ? "have" : "has"} been transferred to you.`,
//         meta: { count: leadIds.length },
//       });
//     }

//     // ── Status-wise breakdown (kitni-kitni leads kis status ki gayi) ──
//     const statusBreakdown = matchedLeads.reduce((acc, lead) => {
//       const key = lead.status || "Unknown";
//       acc[key] = (acc[key] || 0) + 1;
//       return acc;
//     }, {});

//     const statusBreakdownArr = Object.entries(statusBreakdown).map(
//       ([status, count]) => ({ status, count })
//     );

//     res.json({
//       success: true,
//       message: `${leadIds.length} leads transferred successfully`,
//       from: fromCounselorId,
//       to: { id: toCounselor._id, name: toCounselor.name },
//       mode: targetDate ? "day-wise" : "month-wise",
//       range: targetDate ? { targetDate } : { month, year },
//       statusFilter: status || "all",
//       totalTransferred: leadIds.length,
//       statusBreakdown: statusBreakdownArr,
//     });
//   } catch (err) {
//     console.error("Error in transferLeads:", err);
//     res.status(500).json({
//       success: false,
//       message: "Error transferring leads: " + err.message,
//     });
//   }
// };
// /* =====================================================
//    MODULE 4 — LEAD ANALYTICS
// ===================================================== */
// export const getLeadAnalytics = async (req, res) => {
//   try {
//     const isStaffAdmin = ["admin", "subadmin"].includes(req.user?.role);
//     let scopeFilter = {};

//     if (!isStaffAdmin) {
//       const viewableIds = await getViewableCounselorIds(req.user);
//       scopeFilter = { assignedTo: { $in: viewableIds } };
//     }

//     const { fromDate, toDate } = req.query;
//     if (fromDate || toDate) {
//       scopeFilter.createdAt = {};
//       if (fromDate) scopeFilter.createdAt.$gte = new Date(`${fromDate}T00:00:00+05:30`);
//       if (toDate) scopeFilter.createdAt.$lte = new Date(`${toDate}T23:59:59.999+05:30`);
//     }

//     const leads = await Lead.find(scopeFilter)
//       .select("source status createdAt assignedAt firstResponseAt lastFollowUpAt lostReason leadScore")
//       .lean();

//     const totalLeads = leads.length;
//     const admittedCount = leads.filter((l) => l.status === ADMITTED_STATUS).length;
//     const overallConversionRate = totalLeads > 0 ? +((admittedCount / totalLeads) * 100).toFixed(2) : 0;

//     // ---- By source ----
//     const bySourceMap = {};
//     leads.forEach((l) => {
//       const src = l.source || "Website";
//       if (!bySourceMap[src]) bySourceMap[src] = { source: src, total: 0, admitted: 0 };
//       bySourceMap[src].total += 1;
//       if (l.status === ADMITTED_STATUS) bySourceMap[src].admitted += 1;
//     });
//     const bySource = Object.values(bySourceMap).map((s) => ({
//       ...s,
//       conversionRate: s.total > 0 ? +((s.admitted / s.total) * 100).toFixed(2) : 0,
//     }));

//     // ---- Status funnel ----
//     const statusFunnelMap = {};
//     leads.forEach((l) => {
//       const st = l.status || "New";
//       statusFunnelMap[st] = (statusFunnelMap[st] || 0) + 1;
//     });
//     const statusFunnel = Object.entries(statusFunnelMap).map(([status, count]) => ({ status, count }));

//     // ---- Lost reasons ----
//     const lostReasonsMap = {};
//     leads
//       .filter((l) => LOST_STATUSES.includes(l.status))
//       .forEach((l) => {
//         const reason = l.lostReason || l.status;
//         lostReasonsMap[reason] = (lostReasonsMap[reason] || 0) + 1;
//       });
//     const lostReasons = Object.entries(lostReasonsMap).map(([reason, count]) => ({ reason, count }));

//     // ---- Average first-response time (minutes) ----
//     const responded = leads.filter((l) => l.firstResponseAt);
//     const avgFirstResponseMinutes =
//       responded.length > 0
//         ? Math.round(
//             responded.reduce(
//               (sum, l) => sum + (new Date(l.firstResponseAt) - new Date(l.createdAt)) / 60000,
//               0
//             ) / responded.length
//           )
//         : null;

//     // ---- Average lead age (days) for still-open leads ----
//     const openLeads = leads.filter((l) => l.status !== ADMITTED_STATUS && !LOST_STATUSES.includes(l.status));
//     const now = Date.now();
//     const avgLeadAgeDays =
//       openLeads.length > 0
//         ? +(
//             openLeads.reduce((sum, l) => sum + (now - new Date(l.createdAt).getTime()) / 86400000, 0) /
//             openLeads.length
//           ).toFixed(1)
//         : null;

//     res.status(200).json({
//       success: true,
//       data: {
//         totalLeads,
//         admittedCount,
//         overallConversionRate,
//         avgFirstResponseMinutes,
//         avgLeadAgeDays,
//         bySource,
//         statusFunnel,
//         lostReasons,
//       },
//     });
//   } catch (err) {
//     console.error("getLeadAnalytics error:", err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// /* =====================================================
//    MODULE 5 — SMART LEAD ASSIGNMENT
// ===================================================== */

// /* Re-run assignment for a single lead (e.g. its counselor went inactive,
//  * or it was never assigned). Admin/subadmin only. */
// const notifyBulkAssignments = (countByCounselor, title) => {
//   Object.entries(countByCounselor).forEach(([counselorId, count]) => {
//     notifyCounselor(counselorId, {
//       type: "lead_assigned",
//       title,
//       message: `${count} lead${count > 1 ? "s" : ""} ${count > 1 ? "have" : "has"} been assigned to you.`,
//       meta: { count },
//     });
//   });
// };

// export const autoAssignSingleLead = async (req, res) => {
//   try {
//     const lead = await Lead.findById(req.params.id);
//     if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });

//     const assignment = await autoAssignLead(lead.toObject());
//     if (!assignment) {
//       return res.status(200).json({
//         success: false,
//         message: "No eligible active counselor found for this lead right now.",
//       });
//     }

//     lead.assignedTo = assignment.counselorId;
//     lead.assignedToName = assignment.counselorName;
//     lead.assignedAt = new Date();
//     await lead.save();

//     notifyCounselor(assignment.counselorId, {
//       type: "lead_assigned",
//       title: "New Lead Assigned",
//       message: `${lead.name || "A lead"}${lead.course ? ` (${lead.course})` : ""} has been assigned to you.`,
//       lead: lead._id,
//     });

//     res.status(200).json({ success: true, data: lead });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// /* Bulk: assign every currently-unassigned lead using the active strategy. */
// export const bulkAutoAssignUnassigned = async (req, res) => {
//   try {
//     const unassigned = await Lead.find({ assignedTo: null }).limit(1000);

//     let assignedCount = 0;
//     const countByCounselor = {};
//     for (const lead of unassigned) {
//       const assignment = await autoAssignLead(lead.toObject());
//       if (!assignment) continue;
//       lead.assignedTo = assignment.counselorId;
//       lead.assignedToName = assignment.counselorName;
//       lead.assignedAt = new Date();
//       await lead.save();
//       assignedCount += 1;
//       countByCounselor[assignment.counselorId] = (countByCounselor[assignment.counselorId] || 0) + 1;
//     }

//     notifyBulkAssignments(countByCounselor, "New Leads Assigned");

//     res.status(200).json({
//       success: true,
//       message: `${assignedCount} of ${unassigned.length} unassigned leads were assigned.`,
//       totalUnassigned: unassigned.length,
//       assignedCount,
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// /* "If counselor is inactive then assign another counselor" — finds every
//  * still-open lead currently sitting with an inactive counselor and
//  * reassigns it. This is an explicit admin action, not something that fires
//  * silently as a side effect of changing a counselor's status. */
// export const reassignLeadsFromInactiveCounselors = async (req, res) => {
//   try {
//     const inactiveCounselors = await Counselor.find({ status: { $ne: "active" } }).select("_id");
//     const inactiveIds = inactiveCounselors.map((c) => c._id);

//     if (!inactiveIds.length) {
//       return res.status(200).json({ success: true, message: "No inactive counselors found.", reassignedCount: 0 });
//     }

//     const stuckLeads = await Lead.find({
//       assignedTo: { $in: inactiveIds },
//       status: { $nin: [ADMITTED_STATUS, ...LOST_STATUSES] },
//     }).limit(1000);

//     let reassignedCount = 0;
//     const countByCounselor = {};
//     for (const lead of stuckLeads) {
//       const assignment = await autoAssignLead(lead.toObject());
//       if (!assignment) continue;
//       lead.assignedTo = assignment.counselorId;
//       lead.assignedToName = assignment.counselorName;
//       lead.assignedAt = new Date();
//       await lead.save();
//       reassignedCount += 1;
//       countByCounselor[assignment.counselorId] = (countByCounselor[assignment.counselorId] || 0) + 1;
//     }

//     notifyBulkAssignments(countByCounselor, "Leads Reassigned To You");

//     res.status(200).json({
//       success: true,
//       message: `${reassignedCount} of ${stuckLeads.length} leads stuck with inactive counselors were reassigned.`,
//       totalStuck: stuckLeads.length,
//       reassignedCount,
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// /* =====================================================
//    MODULE 11 — AI LEAD SCORING
// ===================================================== */

// /* On-demand recalculation for one lead — also returns which signals
//  * contributed, useful for an admin/counselor "why this score" view. */
// export const getLeadScoreDetail = async (req, res) => {
//   try {
//     const lead = await Lead.findById(req.params.id);
//     if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });

//     const result = await recalculateLeadScore(lead);
//     res.status(200).json({ success: true, ...result, tierLabel: TIER_LABELS[result.tier] });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// /* Admin: trigger the full sweep manually, same idea as Module 8's "run now". */
// export const rescoreAllLeads = async (req, res) => {
//   try {
//     const result = await recalculateAllOpenLeadScores();
//     res.status(200).json({ success: true, ...result });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// /* Tier breakdown across all open leads — Cold/Warm/Hot/Priority counts,
//  * scoped the same way as Module 4's analytics (counselor/TL/admin). */
// export const getScoreBreakdown = async (req, res) => {
//   try {
//     const isStaffAdmin = ["admin", "subadmin"].includes(req.user?.role);
//     let filter = { status: { $nin: [ADMITTED_STATUS, ...LOST_STATUSES] } };

//     if (!isStaffAdmin) {
//       const viewableIds = await getViewableCounselorIds(req.user);
//       filter.assignedTo = { $in: viewableIds };
//     }

//     const leads = await Lead.find(filter).select("leadScore").lean();

//     const breakdown = { cold: 0, warm: 0, hot: 0, priority: 0 };
//     leads.forEach((l) => {
//       breakdown[getTierFromScore(l.leadScore || 0)] += 1;
//     });

//     res.status(200).json({ success: true, data: breakdown, total: leads.length });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };












// import Lead from "../models/counselor/Lead.js";
// import Counselor from "../models/counselor/Counselor.js";
// import XLSX from "xlsx";
// import mongoose from "mongoose";
// import { getViewableCounselorIds } from "../utilities/teamScope.js";
// import { ADMITTED_STATUS, LOST_STATUSES } from "../constant/leadStatus.js";
// import { autoAssignLead, getAssignmentConfig } from "../utilities/leadAssignmentEngine.js";
// import { notifyCounselor } from "../utilities/notifyCounselor.js";
// import { recalculateLeadScore, recalculateAllOpenLeadScores } from "../utilities/leadScoringEngine.js";
// import { getTierFromScore, TIER_LABELS } from "../constant/leadScoring.js";
// import { groupHistoryByDate, toIST } from "../utilities/groupHistoryByDate.js";

// /* =====================================================
//    LEADS
// ===================================================== */

// export const getLeads = async (req, res) => {
//   try {
//     const {
//       page = 1,
//       limit,
//       searchTerm,
//       status,
//       fromDate,
//       toDate,
//       counselorId,
//       unassignedOnly,
//       date,
//     } = req.query;

//     let query = {};

//     if (status) query.status = status;

//     const viewableIds = await getViewableCounselorIds(req.user);
//     if (viewableIds === null) {
//       if (counselorId) query.assignedTo = counselorId;
//       if (unassignedOnly === "true") query.assignedTo = { $exists: false };
//     } else {
//       query.assignedTo = { $in: viewableIds.map((id) => new mongoose.Types.ObjectId(id)) };
//     }

//     if (searchTerm) {
//       query.$or = [
//         { name: { $regex: searchTerm, $options: "i" } },
//         { phone: { $regex: searchTerm, $options: "i" } },
//         { city: { $regex: searchTerm, $options: "i" } },
//       ];
//     }

//     if (date) {
//       const startIST = new Date(`${date}T00:00:00+05:30`);
//       const endIST = new Date(`${date}T23:59:59.999+05:30`);
//       query.updatedAt = { $gte: startIST, $lte: endIST };
//     }

//     if (!date && (fromDate || toDate)) {
//       query.createdAt = {};
//       if (fromDate) query.createdAt.$gte = new Date(`${fromDate}T00:00:00+05:30`);
//       if (toDate) query.createdAt.$lte = new Date(`${toDate}T23:59:59.999+05:30`);
//     }

//     let leadsQuery = Lead.find(query)
//       .populate("assignedTo", "name email")
//       .sort({ updatedAt: -1 });

//     if (limit !== "all") {
//       const pageSize = parseInt(limit) || 40;
//       const skip = (parseInt(page) - 1) * pageSize;
//       leadsQuery = leadsQuery.skip(skip).limit(pageSize);
//     }

//     const [rawLeads, total, statusStats] = await Promise.all([
//       leadsQuery.lean(),
//       Lead.countDocuments(query),
//       Lead.aggregate([
//         { $match: query },
//         { $group: { _id: "$status", count: { $sum: 1 } } },
//       ]),
//     ]);

//     // Enrich: remarkCount + historyByDate + IST timestamps
//     const leads = rawLeads.map((lead) => ({
//       ...lead,
//       remarkCount: (lead.followUpHistory || []).length,
//       historyByDate: groupHistoryByDate(lead.followUpHistory),
//       createdAtIST: toIST(lead.createdAt),
//       updatedAtIST: toIST(lead.updatedAt),
//       lastFollowUpAtIST: toIST(lead.lastFollowUpAt),
//     }));

//     const finalLimit = limit === "all" ? total : parseInt(limit) || 40;

//     res.json({
//       success: true,
//       total,
//       data: leads,
//       stats: statusStats,
//       totalPages: Math.ceil(total / finalLimit) || 1,
//       currentPage: parseInt(page),
//     });
//   } catch (err) {
//     res
//       .status(500)
//       .json({ success: false, message: "Error fetching leads: " + err.message });
//   }
// };

// export const getLead = async (req, res) => {
//   try {
//     if (!req.user || !req.user._id) {
//       return res
//         .status(401)
//         .json({ success: false, message: "User not authenticated" });
//     }

//     const lead = await Lead.findById(req.params.id).lean();

//     if (!lead) {
//       return res.status(404).json({ success: false, message: "Lead not found" });
//     }

//     const viewableIds = await getViewableCounselorIds(req.user);
//     if (viewableIds !== null && !viewableIds.includes(String(lead.assignedTo))) {
//       return res.status(403).json({ success: false, message: "Access denied" });
//     }

//     return res.json({
//       success: true,
//       data: {
//         ...lead,
//         remarkCount: (lead.followUpHistory || []).length,
//         historyByDate: groupHistoryByDate(lead.followUpHistory),
//         createdAtIST: toIST(lead.createdAt),
//         updatedAtIST: toIST(lead.updatedAt),
//         lastFollowUpAtIST: toIST(lead.lastFollowUpAt),
//       },
//     });
//   } catch (err) {
//     console.error("Error in getLead:", err);
//     res.status(500).json({ success: false, message: "Server Error: " + err.message });
//   }
// };

// const VALID_SOURCES = ["Website Inquiry", "Website Registration", "Manual Upload", "Imported Lead", "Referral", "Campaign", "Other"];

// export const createLead = async (req, res) => {
//   try {
//     const source = VALID_SOURCES.includes(req.body.source) ? req.body.source : "Manual Upload";
//     let assignedTo = req.body.assignedTo || null;
//     let assignedToName = req.body.assignedToName || "";

//     if (!assignedTo) {
//       const config = await getAssignmentConfig();
//       if (config.autoAssignOnCreate) {
//         const assignment = await autoAssignLead({
//           state: req.body.state,
//           city: req.body.city,
//           course: req.body.course,
//           universityName: req.body.universityName,
//           leadScore: 0,
//         });
//         if (assignment) {
//           assignedTo = assignment.counselorId;
//           assignedToName = assignment.counselorName;
//         }
//       }
//     }

//     const lead = await Lead.create({
//       name: req.body.name,
//       phone: req.body.phone,
//       email: req.body.email,
//       course: req.body.course,
//       city: req.body.city,
//       state: req.body.state,

//       referralName: req.body.referralName,
//       studentName: req.body.studentName,
//       referralMobile: req.body.referralMobile,
//       branch: req.body.branch,
//       universityName: req.body.universityName,

//       remark: req.body.remark,
//       action: req.body.action,

//       followUpDate: req.body.followUpDate,
//       reminderDate: req.body.reminderDate,
//       reminderTime: req.body.reminderTime,

//       // ✅ Khali history — pehli entry tab banegi jab counselor pehli baar update kare
//       followUpHistory: [],

//       source,
//       assignedTo,
//       assignedToName,
//       assignedAt: assignedTo ? new Date() : null,
//     });

//     if (assignedTo) {
//       notifyCounselor(assignedTo, {
//         type: "lead_assigned",
//         title: "New Lead Assigned",
//         message: `${lead.name || "A new lead"}${lead.course ? ` (${lead.course})` : ""} has been assigned to you.`,
//         lead: lead._id,
//       });
//     }

//     res.json({ success: true, data: lead });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// export const updateLead = async (req, res) => {
//   try {
//     const existing = await Lead.findById(req.params.id);
//     if (!existing) {
//       return res.status(404).json({ success: false, message: "Lead not found" });
//     }

//     const updates = { ...req.body };

//     // ✅ CRITICAL: client se aaya followUpHistory KABHI mat lo
//     //    Warna existing data overwrite ho jayega.
//     delete updates.followUpHistory;

//     // Server-computed fields bhi delete karo (client inhe overwrite na kar sake)
//     delete updates.leadScore;
//     delete updates.firstResponseAt;
//     delete updates.assignedAt;
//     delete updates.resolvedAt;
//     delete updates.firedAutomationSteps;

//     const now = new Date();
//     const isCounselorAction =
//       "status" in updates || "remark" in updates || "action" in updates;

//     // ✅ History me sirf nayi entry push hogi (append-only, existing safe)
//     let historyEntry = null;
//     if (isCounselorAction && (updates.remark || updates.status)) {
//       historyEntry = {
//         date: now,
//         remark: updates.remark ?? existing.remark ?? "",
//         status: updates.status ?? existing.status ?? "New",
//       };
//     }

//     if (isCounselorAction && !existing.firstResponseAt) {
//       updates.firstResponseAt = now;
//     }

//     if (isCounselorAction) {
//       updates.lastFollowUpAt = now;
//       updates.firedAutomationSteps = [];
//     }

//     if ("status" in updates) {
//       if (LOST_STATUSES.includes(updates.status) && existing.status !== updates.status) {
//         updates.lostReason = updates.remark?.trim() ? updates.remark : updates.status;
//       } else if (!LOST_STATUSES.includes(updates.status)) {
//         updates.lostReason = null;
//       }

//       const isTerminal = updates.status === ADMITTED_STATUS || LOST_STATUSES.includes(updates.status);
//       if (isTerminal && existing.status !== updates.status && !existing.resolvedAt) {
//         updates.resolvedAt = now;
//       } else if (!isTerminal) {
//         updates.resolvedAt = null;
//       }
//     }

//     let reassignedTo = null;
//     if ("assignedTo" in updates && String(updates.assignedTo || "") !== String(existing.assignedTo || "")) {
//       updates.assignedAt = now;
//       reassignedTo = updates.assignedTo;
//     }

//     // ✅ $set + optional $push — existing history untouched
//     const updatePayload = { $set: updates };
//     if (historyEntry) {
//       updatePayload.$push = { followUpHistory: historyEntry };
//     }

//     const updated = await Lead.findByIdAndUpdate(
//       req.params.id,
//       updatePayload,
//       { new: true, runValidators: true }
//     );

//     if (reassignedTo) {
//       notifyCounselor(reassignedTo, {
//         type: "lead_assigned",
//         title: "New Lead Assigned",
//         message: `${updated.name || "A lead"}${updated.course ? ` (${updated.course})` : ""} has been assigned to you.`,
//         lead: updated._id,
//       });
//     }

//     const leanUpdated = updated.toObject();
//     res.json({
//       success: true,
//       data: {
//         ...leanUpdated,
//         remarkCount: (leanUpdated.followUpHistory || []).length,
//         historyByDate: groupHistoryByDate(leanUpdated.followUpHistory),
//         updatedAtIST: toIST(leanUpdated.updatedAt),
//       },
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// export const deleteLead = async (req, res) => {
//   try {
//     await Lead.findByIdAndDelete(req.params.id);
//     res.json({ success: true, message: "Lead deleted" });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// export const bulkDeleteLeads = async (req, res) => {
//   try {
//     const { status, counselorId } = req.query;

//     if (!status || !counselorId) {
//       return res.status(400).json({
//         success: false,
//         message: "Status and Counselor ID are required",
//       });
//     }

//     const result = await Lead.deleteMany({
//       status: status,
//       assignedTo: counselorId,
//     });

//     res.json({
//       success: true,
//       message: `${result.deletedCount} leads deleted successfully`,
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// /* =====================================================
//    UPLOAD EXCEL
// ===================================================== */

// export const uploadLeads = async (req, res) => {
//   try {
//     if (!req.file) {
//       return res
//         .status(400)
//         .json({ success: false, message: "File required" });
//     }

//     const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
//     const sheet = XLSX.utils.sheet_to_json(
//       workbook.Sheets[workbook.SheetNames[0]]
//     );

//     const normalizeRow = (row) => {
//       const out = {};
//       for (const key of Object.keys(row)) {
//         out[key.trim().toLowerCase().replace(/\s+/g, "")] = row[key];
//       }
//       return out;
//     };

//     const get = (row, ...variants) => {
//       for (const v of variants) {
//         const key = v.trim().toLowerCase().replace(/\s+/g, "");
//         if (
//           row[key] !== undefined &&
//           row[key] !== null &&
//           String(row[key]).trim() !== ""
//         ) {
//           return String(row[key]).trim();
//         }
//       }
//       return "";
//     };

//     const batchSource = VALID_SOURCES.includes(req.body?.source) ? req.body.source : null;

//     const leads = sheet
//       .map((rawRow) => {
//         const l = normalizeRow(rawRow);
//         const rowSource = get(l, "source", "leadsource", "lead source");
//         return {
//           name: get(l, "name", "fullname", "full name", "studentname", "student name"),
//           phone: get(l, "phone", "phoneno", "phone no", "mobile", "mobileno", "mobile no", "contact", "contactno"),
//           email: get(l, "email", "emailid", "email id", "email address"),
//           course: get(l, "course", "program", "programme", "stream"),
//           city: get(l, "city", "location", "address", "district"),
//           state: get(l, "state", "region"),
//           referralName: get(l, "referralname", "referral name", "referral", "referredby", "referred by"),
//           studentName: get(l, "studentname", "student name", "student"),
//           referralMobile: get(l, "referralmobile", "referral mobile", "referralphone", "referral phone"),
//           branch: get(l, "branch", "centre", "center"),
//           universityName: get(l, "universityname", "university name", "university", "college", "collegename", "college name"),
//           remark: get(l, "remark", "remarks", "note", "notes", "comment", "comments"),
//           action: get(l, "action", "actions", "nextstep", "next step"),
//           status: "New",
//           source: VALID_SOURCES.includes(rowSource) ? rowSource : batchSource || "Imported Lead",
//           followUpHistory: [], // ✅ khali — existing safe, naye leads bhi khali
//         };
//       })
//       .filter((l) => l.phone && l.phone.length >= 6);

//     if (!leads.length) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "No valid leads found. Check that your Excel has a 'phone' column with data.",
//       });
//     }

//     const explicitAutoAssign = req.body?.autoAssign === "true" || req.body?.autoAssign === true;

//     if (explicitAutoAssign) {
//       const assignedCountByCounselor = {};
//       for (const lead of leads) {
//         const assignment = await autoAssignLead(lead);
//         if (assignment) {
//           lead.assignedTo = assignment.counselorId;
//           lead.assignedToName = assignment.counselorName;
//           lead.assignedAt = new Date();
//           assignedCountByCounselor[assignment.counselorId] =
//             (assignedCountByCounselor[assignment.counselorId] || 0) + 1;
//         }
//       }

//       const inserted = await Lead.insertMany(leads, { ordered: false });

//       Object.entries(assignedCountByCounselor).forEach(([counselorId, count]) => {
//         notifyCounselor(counselorId, {
//           type: "lead_assigned",
//           title: "New Leads Assigned",
//           message: `${count} new lead${count > 1 ? "s" : ""} from a bulk upload ${count > 1 ? "have" : "has"} been assigned to you.`,
//           meta: { count },
//         });
//       });

//       return res.json({
//         success: true,
//         total: inserted.length,
//         skipped: leads.length - inserted.length,
//       });
//     }

//     const inserted = await Lead.insertMany(leads, { ordered: false });
//     res.json({
//       success: true,
//       total: inserted.length,
//       skipped: leads.length - inserted.length,
//     });
//   } catch (err) {
//     if (err.name === "BulkWriteError") {
//       return res.json({
//         success: true,
//         total: err.result?.nInserted || 0,
//         message: `Inserted with some duplicates skipped`,
//       });
//     }
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// /* =====================================================
//    ASSIGN LEADS
// ===================================================== */

// export const assignSelectedLeads = async (req, res) => {
//   try {
//     const { leadIds, assignments } = req.body;

//     if (!leadIds?.length || !assignments) {
//       return res.status(400).json({
//         success: false,
//         message: "leadIds & assignments required",
//       });
//     }

//     let shuffled = [...leadIds].sort(() => Math.random() - 0.5);

//     for (const [counselorId, count] of Object.entries(assignments)) {
//       if (!count || count <= 0) continue;

//       const counselor = await Counselor.findById(counselorId);
//       if (!counselor) continue;

//       const selected = shuffled.splice(0, count);
//       if (!selected.length) break;

//       await Lead.updateMany(
//         { _id: { $in: selected }, assignedTo: null },
//         {
//           $set: {
//             assignedTo: counselor._id,
//             assignedToName: counselor.name,
//             assignedAt: new Date(),
//           },
//         }
//       );

//       if (selected.length > 0) {
//         notifyCounselor(counselor._id, {
//           type: "lead_assigned",
//           title: "New Leads Assigned",
//           message: `${selected.length} new lead${selected.length > 1 ? "s" : ""} ${selected.length > 1 ? "have" : "has"} been assigned to you.`,
//           meta: { count: selected.length },
//         });
//       }
//     }

//     const today = new Date();
//     today.setHours(0, 0, 0, 0);
//     const todayAssigned = await Lead.countDocuments({
//       assignedTo: { $ne: null },
//       updatedAt: { $gte: today },
//     });

//     res.json({
//       success: true,
//       message: "Leads assigned successfully",
//       todayAssigned,
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// export const getLeadsByCounselorId = async (req, res) => {
//   try {
//     const {
//       page = 1,
//       limit = 30,
//       searchTerm,
//       status,
//       fromDate,
//       toDate,
//     } = req.query;

//     const isStaffAdmin = ["admin", "subadmin"].includes(req.user?.role);
//     let id;
//     if (isStaffAdmin) {
//       id = req.query.id;
//     } else {
//       const viewableIds = await getViewableCounselorIds(req.user);
//       const requestedId = req.query.id ? String(req.query.id) : String(req.user._id);
//       if (!viewableIds.includes(requestedId)) {
//         return res.status(403).json({ success: false, message: "Access denied" });
//       }
//       id = requestedId;
//     }

//     if (!id)
//       return res
//         .status(400)
//         .json({ success: false, message: "Counselor ID is required" });

//     const skip = (parseInt(page) - 1) * parseInt(limit);
//     let query = { assignedTo: id };

//     if (status) query.status = status;

//     const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

//     if (searchTerm) {
//       const safeSearchTerm = escapeRegex(searchTerm.trim());
//       query.$or = [
//         { name: { $regex: safeSearchTerm, $options: "i" } },
//         { phone: { $regex: safeSearchTerm, $options: "i" } },
//         { city: { $regex: safeSearchTerm, $options: "i" } },
//       ];
//     }

//     if (fromDate || toDate) {
//       query.createdAt = {};
//       if (fromDate) query.createdAt.$gte = new Date(`${fromDate}T00:00:00+05:30`);
//       if (toDate)   query.createdAt.$lte = new Date(`${toDate}T23:59:59.999+05:30`);
//     }

//     // IST midnight → UTC
//     const nowIST = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
//     const todayIST = new Date(nowIST);
//     todayIST.setHours(0, 0, 0, 0);
//     const todayStartUTC = new Date(todayIST.getTime() - (5.5 * 60 * 60 * 1000));

//     const [rawLeads, total, statusStats, todayStats] = await Promise.all([
//       Lead.find(query)
//         .sort({ createdAt: -1 })
//         .skip(limit === "all" ? 0 : skip)
//         .limit(limit === "all" ? 0 : parseInt(limit))
//         .lean(),
//       Lead.countDocuments(query),

//       Lead.aggregate([
//         { $match: { assignedTo: new mongoose.Types.ObjectId(id) } },
//         { $group: { _id: "$status", count: { $sum: 1 } } },
//       ]),

//       Lead.aggregate([
//         {
//           $match: {
//             assignedTo: new mongoose.Types.ObjectId(id),
//             updatedAt: { $gte: todayStartUTC },
//           },
//         },
//         { $group: { _id: "$status", count: { $sum: 1 } } },
//       ]),
//     ]);

//     const leads = rawLeads.map((lead) => ({
//       ...lead,
//       remarkCount: (lead.followUpHistory || []).length,
//       historyByDate: groupHistoryByDate(lead.followUpHistory),
//       createdAtIST: toIST(lead.createdAt),
//       updatedAtIST: toIST(lead.updatedAt),
//       lastFollowUpAtIST: toIST(lead.lastFollowUpAt),
//     }));

//     res.json({
//       success: true,
//       total,
//       data: leads,
//       stats: statusStats,
//       todayStats,
//       totalPages: Math.ceil(total / (limit === "all" ? total : parseInt(limit))) || 1,
//       currentPage: parseInt(page),
//     });
//   } catch (err) {
//     console.error("Error in getLeadsByCounselorId:", err);
//     res
//       .status(500)
//       .json({ success: false, message: "Backend Error: " + err.message });
//   }
// };

// /* =====================================================
//    🔥 COUNSELOR DAILY REMARKS & ACTIONS REPORT
// ===================================================== */
// export const getCounselorDailyReport = async (req, res) => {
//   try {
//     const { counselorId, targetDate } = req.query;

//     if (!counselorId || !targetDate) {
//       return res.status(400).json({
//         success: false,
//         message: "Counselor ID and targetDate (YYYY-MM-DD) are required",
//       });
//     }

//     const startIST = new Date(`${targetDate}T00:00:00+05:30`);
//     const endIST = new Date(`${targetDate}T23:59:59.999+05:30`);

//     const report = await Lead.aggregate([
//       {
//         $match: {
//           assignedTo: new mongoose.Types.ObjectId(counselorId),
//           "followUpHistory.date": { $gte: startIST, $lte: endIST },
//         },
//       },
//       { $unwind: "$followUpHistory" },
//       {
//         $match: {
//           "followUpHistory.date": { $gte: startIST, $lte: endIST },
//         },
//       },
//       {
//         $project: {
//           _id: 1,
//           leadName: "$name",
//           leadPhone: "$phone",
//           course: "$course",
//           city: "$city",
//           remarkAtThatTime: "$followUpHistory.remark",
//           statusAtThatTime: "$followUpHistory.status",
//           changedAt: "$followUpHistory.date",
//         },
//       },
//       { $sort: { changedAt: -1 } },
//     ]);

//     const enrichedReport = report.map((r) => ({
//       ...r,
//       changedAtIST: toIST(r.changedAt),
//     }));

//     res.json({
//       success: true,
//       date: targetDate,
//       counselorId,
//       totalRemarksChanged: enrichedReport.length,
//       data: enrichedReport,
//     });
//   } catch (err) {
//     res.status(500).json({
//       success: false,
//       message: "Error generating daily report: " + err.message,
//     });
//   }
// };

// /* =====================================================
//    🔥 TRANSFER LEADS
// ===================================================== */
// export const transferLeads = async (req, res) => {
//   try {
//     const {
//       fromCounselorId,
//       toCounselorId,
//       status,
//       targetDate,
//       month,
//       year,
//       count,
//       dateField = "createdAt",
//     } = req.body;

//     if (!fromCounselorId || !toCounselorId) {
//       return res.status(400).json({
//         success: false,
//         message: "fromCounselorId and toCounselorId are required",
//       });
//     }

//     if (fromCounselorId === toCounselorId) {
//       return res.status(400).json({
//         success: false,
//         message: "fromCounselorId and toCounselorId cannot be the same",
//       });
//     }

//     if (!targetDate && !(month && year)) {
//       return res.status(400).json({
//         success: false,
//         message: "Provide either targetDate (day-wise) OR month & year (month-wise)",
//       });
//     }

//     const toCounselor = await Counselor.findById(toCounselorId);
//     if (!toCounselor) {
//       return res.status(404).json({
//         success: false,
//         message: "Target counselor (toCounselorId) not found",
//       });
//     }

//     let startIST, endIST;

//     if (targetDate) {
//       startIST = new Date(`${targetDate}T00:00:00+05:30`);
//       endIST = new Date(`${targetDate}T23:59:59.999+05:30`);
//     } else {
//       const m = parseInt(month);
//       const y = parseInt(year);

//       if (m < 1 || m > 12) {
//         return res.status(400).json({
//           success: false,
//           message: "month must be between 1 and 12",
//         });
//       }

//       const mm = String(m).padStart(2, "0");
//       startIST = new Date(`${y}-${mm}-01T00:00:00+05:30`);
//       const nextMonth = m === 12 ? 1 : m + 1;
//       const nextYear = m === 12 ? y + 1 : y;
//       const nmm = String(nextMonth).padStart(2, "0");
//       endIST = new Date(
//         new Date(`${nextYear}-${nmm}-01T00:00:00+05:30`).getTime() - 1
//       );
//     }

//     let query = {
//       assignedTo: fromCounselorId,
//       [dateField]: { $gte: startIST, $lte: endIST },
//     };

//     if (status) query.status = status;

//     let leadsQuery = Lead.find(query).sort({ [dateField]: 1 });

//     const parsedCount = parseInt(count);
//     if (count && parsedCount > 0) {
//       leadsQuery = leadsQuery.limit(parsedCount);
//     }

//     const matchedLeads = await leadsQuery.select("_id status").lean();

//     if (!matchedLeads.length) {
//       return res.json({
//         success: true,
//         message: "No matching leads found to transfer",
//         totalTransferred: 0,
//         statusBreakdown: [],
//       });
//     }

//     const leadIds = matchedLeads.map((l) => l._id);

//     await Lead.updateMany(
//       { _id: { $in: leadIds } },
//       {
//         $set: {
//           assignedTo: toCounselor._id,
//           assignedToName: toCounselor.name,
//           assignedAt: new Date(),
//         },
//       }
//     );

//     if (leadIds.length > 0) {
//       notifyCounselor(toCounselor._id, {
//         type: "lead_assigned",
//         title: "Leads Transferred To You",
//         message: `${leadIds.length} lead${leadIds.length > 1 ? "s" : ""} ${leadIds.length > 1 ? "have" : "has"} been transferred to you.`,
//         meta: { count: leadIds.length },
//       });
//     }

//     const statusBreakdown = matchedLeads.reduce((acc, lead) => {
//       const key = lead.status || "Unknown";
//       acc[key] = (acc[key] || 0) + 1;
//       return acc;
//     }, {});

//     const statusBreakdownArr = Object.entries(statusBreakdown).map(
//       ([status, count]) => ({ status, count })
//     );

//     res.json({
//       success: true,
//       message: `${leadIds.length} leads transferred successfully`,
//       from: fromCounselorId,
//       to: { id: toCounselor._id, name: toCounselor.name },
//       mode: targetDate ? "day-wise" : "month-wise",
//       range: targetDate ? { targetDate } : { month, year },
//       statusFilter: status || "all",
//       totalTransferred: leadIds.length,
//       statusBreakdown: statusBreakdownArr,
//     });
//   } catch (err) {
//     console.error("Error in transferLeads:", err);
//     res.status(500).json({
//       success: false,
//       message: "Error transferring leads: " + err.message,
//     });
//   }
// };

// /* =====================================================
//    MODULE 4 — LEAD ANALYTICS
// ===================================================== */
// export const getLeadAnalytics = async (req, res) => {
//   try {
//     const isStaffAdmin = ["admin", "subadmin"].includes(req.user?.role);
//     let scopeFilter = {};

//     if (!isStaffAdmin) {
//       const viewableIds = await getViewableCounselorIds(req.user);
//       scopeFilter = { assignedTo: { $in: viewableIds } };
//     }

//     const { fromDate, toDate } = req.query;
//     if (fromDate || toDate) {
//       scopeFilter.createdAt = {};
//       if (fromDate) scopeFilter.createdAt.$gte = new Date(`${fromDate}T00:00:00+05:30`);
//       if (toDate) scopeFilter.createdAt.$lte = new Date(`${toDate}T23:59:59.999+05:30`);
//     }

//     const leads = await Lead.find(scopeFilter)
//       .select("source status createdAt assignedAt firstResponseAt lastFollowUpAt lostReason leadScore")
//       .lean();

//     const totalLeads = leads.length;
//     const admittedCount = leads.filter((l) => l.status === ADMITTED_STATUS).length;
//     const overallConversionRate = totalLeads > 0 ? +((admittedCount / totalLeads) * 100).toFixed(2) : 0;

//     const bySourceMap = {};
//     leads.forEach((l) => {
//       const src = l.source || "Website";
//       if (!bySourceMap[src]) bySourceMap[src] = { source: src, total: 0, admitted: 0 };
//       bySourceMap[src].total += 1;
//       if (l.status === ADMITTED_STATUS) bySourceMap[src].admitted += 1;
//     });
//     const bySource = Object.values(bySourceMap).map((s) => ({
//       ...s,
//       conversionRate: s.total > 0 ? +((s.admitted / s.total) * 100).toFixed(2) : 0,
//     }));

//     const statusFunnelMap = {};
//     leads.forEach((l) => {
//       const st = l.status || "New";
//       statusFunnelMap[st] = (statusFunnelMap[st] || 0) + 1;
//     });
//     const statusFunnel = Object.entries(statusFunnelMap).map(([status, count]) => ({ status, count }));

//     const lostReasonsMap = {};
//     leads
//       .filter((l) => LOST_STATUSES.includes(l.status))
//       .forEach((l) => {
//         const reason = l.lostReason || l.status;
//         lostReasonsMap[reason] = (lostReasonsMap[reason] || 0) + 1;
//       });
//     const lostReasons = Object.entries(lostReasonsMap).map(([reason, count]) => ({ reason, count }));

//     const responded = leads.filter((l) => l.firstResponseAt);
//     const avgFirstResponseMinutes =
//       responded.length > 0
//         ? Math.round(
//             responded.reduce(
//               (sum, l) => sum + (new Date(l.firstResponseAt) - new Date(l.createdAt)) / 60000,
//               0
//             ) / responded.length
//           )
//         : null;

//     const openLeads = leads.filter((l) => l.status !== ADMITTED_STATUS && !LOST_STATUSES.includes(l.status));
//     const now = Date.now();
//     const avgLeadAgeDays =
//       openLeads.length > 0
//         ? +(
//             openLeads.reduce((sum, l) => sum + (now - new Date(l.createdAt).getTime()) / 86400000, 0) /
//             openLeads.length
//           ).toFixed(1)
//         : null;

//     res.status(200).json({
//       success: true,
//       data: {
//         totalLeads,
//         admittedCount,
//         overallConversionRate,
//         avgFirstResponseMinutes,
//         avgLeadAgeDays,
//         bySource,
//         statusFunnel,
//         lostReasons,
//       },
//     });
//   } catch (err) {
//     console.error("getLeadAnalytics error:", err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// /* =====================================================
//    MODULE 5 — SMART LEAD ASSIGNMENT
// ===================================================== */

// const notifyBulkAssignments = (countByCounselor, title) => {
//   Object.entries(countByCounselor).forEach(([counselorId, count]) => {
//     notifyCounselor(counselorId, {
//       type: "lead_assigned",
//       title,
//       message: `${count} lead${count > 1 ? "s" : ""} ${count > 1 ? "have" : "has"} been assigned to you.`,
//       meta: { count },
//     });
//   });
// };

// export const autoAssignSingleLead = async (req, res) => {
//   try {
//     const lead = await Lead.findById(req.params.id);
//     if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });

//     const assignment = await autoAssignLead(lead.toObject());
//     if (!assignment) {
//       return res.status(200).json({
//         success: false,
//         message: "No eligible active counselor found for this lead right now.",
//       });
//     }

//     lead.assignedTo = assignment.counselorId;
//     lead.assignedToName = assignment.counselorName;
//     lead.assignedAt = new Date();
//     await lead.save();

//     notifyCounselor(assignment.counselorId, {
//       type: "lead_assigned",
//       title: "New Lead Assigned",
//       message: `${lead.name || "A lead"}${lead.course ? ` (${lead.course})` : ""} has been assigned to you.`,
//       lead: lead._id,
//     });

//     res.status(200).json({ success: true, data: lead });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// export const bulkAutoAssignUnassigned = async (req, res) => {
//   try {
//     const unassigned = await Lead.find({ assignedTo: null }).limit(1000);

//     let assignedCount = 0;
//     const countByCounselor = {};
//     for (const lead of unassigned) {
//       const assignment = await autoAssignLead(lead.toObject());
//       if (!assignment) continue;
//       lead.assignedTo = assignment.counselorId;
//       lead.assignedToName = assignment.counselorName;
//       lead.assignedAt = new Date();
//       await lead.save();
//       assignedCount += 1;
//       countByCounselor[assignment.counselorId] = (countByCounselor[assignment.counselorId] || 0) + 1;
//     }

//     notifyBulkAssignments(countByCounselor, "New Leads Assigned");

//     res.status(200).json({
//       success: true,
//       message: `${assignedCount} of ${unassigned.length} unassigned leads were assigned.`,
//       totalUnassigned: unassigned.length,
//       assignedCount,
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// export const reassignLeadsFromInactiveCounselors = async (req, res) => {
//   try {
//     const inactiveCounselors = await Counselor.find({ status: { $ne: "active" } }).select("_id");
//     const inactiveIds = inactiveCounselors.map((c) => c._id);

//     if (!inactiveIds.length) {
//       return res.status(200).json({ success: true, message: "No inactive counselors found.", reassignedCount: 0 });
//     }

//     const stuckLeads = await Lead.find({
//       assignedTo: { $in: inactiveIds },
//       status: { $nin: [ADMITTED_STATUS, ...LOST_STATUSES] },
//     }).limit(1000);

//     let reassignedCount = 0;
//     const countByCounselor = {};
//     for (const lead of stuckLeads) {
//       const assignment = await autoAssignLead(lead.toObject());
//       if (!assignment) continue;
//       lead.assignedTo = assignment.counselorId;
//       lead.assignedToName = assignment.counselorName;
//       lead.assignedAt = new Date();
//       await lead.save();
//       reassignedCount += 1;
//       countByCounselor[assignment.counselorId] = (countByCounselor[assignment.counselorId] || 0) + 1;
//     }

//     notifyBulkAssignments(countByCounselor, "Leads Reassigned To You");

//     res.status(200).json({
//       success: true,
//       message: `${reassignedCount} of ${stuckLeads.length} leads stuck with inactive counselors were reassigned.`,
//       totalStuck: stuckLeads.length,
//       reassignedCount,
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// /* =====================================================
//    MODULE 11 — AI LEAD SCORING
// ===================================================== */

// export const getLeadScoreDetail = async (req, res) => {
//   try {
//     const lead = await Lead.findById(req.params.id);
//     if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });

//     const result = await recalculateLeadScore(lead);
//     res.status(200).json({ success: true, ...result, tierLabel: TIER_LABELS[result.tier] });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// export const rescoreAllLeads = async (req, res) => {
//   try {
//     const result = await recalculateAllOpenLeadScores();
//     res.status(200).json({ success: true, ...result });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// export const getScoreBreakdown = async (req, res) => {
//   try {
//     const isStaffAdmin = ["admin", "subadmin"].includes(req.user?.role);
//     let filter = { status: { $nin: [ADMITTED_STATUS, ...LOST_STATUSES] } };

//     if (!isStaffAdmin) {
//       const viewableIds = await getViewableCounselorIds(req.user);
//       filter.assignedTo = { $in: viewableIds };
//     }

//     const leads = await Lead.find(filter).select("leadScore").lean();

//     const breakdown = { cold: 0, warm: 0, hot: 0, priority: 0 };
//     leads.forEach((l) => {
//       breakdown[getTierFromScore(l.leadScore || 0)] += 1;
//     });

//     res.status(200).json({ success: true, data: breakdown, total: leads.length });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };


import mongoose from "mongoose";
import XLSX from "xlsx";
import Lead from "../models/counselor/Lead.js";
import Counselor from "../models/counselor/Counselor.js";
import { ADMITTED_STATUS, LOST_STATUSES } from "../constant/leadStatus.js";
import { autoAssignLead, getAssignmentConfig } from "../utilities/leadAssignmentEngine.js";
import { notifyCounselor } from "../utilities/notifyCounselor.js";
import { recalculateLeadScore, recalculateAllOpenLeadScores } from "../utilities/leadScoringEngine.js";
import { getTierFromScore, TIER_LABELS } from "../constant/leadScoring.js";
import { groupHistoryByDate, toIST } from "../utilities/groupHistoryByDate.js";

/* =====================================================
   CONTROLLER-ONLY VERSION
   Model / database / index me koi change nahi chahiye.
   - Admin / subadmin  -> sab kuch
   - Counselor         -> SIRF apni assigned leads + apni activity
===================================================== */

const ADMIN_ROLES = ["admin", "subadmin"];
const isAdmin = (u) => ADMIN_ROLES.includes(String(u?.role || "").toLowerCase().trim());
const oid = (id) => new mongoose.Types.ObjectId(String(id));
const str = (v) => (v === undefined || v === null ? "" : String(v)); // NoSQL-injection guard
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const fail = (res, code, message) => res.status(code).json({ success: false, message });
const pick = (obj, keys) =>
  keys.reduce((acc, k) => (obj && obj[k] !== undefined ? { ...acc, [k]: obj[k] } : acc), {});

/* ---------- Phone: normalize + duplicate match ---------- */

// "+91 98765-43210" / "09876543210" / 9876543210 -> "9876543210"
const normalizePhone = (value) => {
  const d = String(value ?? "").replace(/\D/g, "");
  return d.length > 10 ? d.slice(-10) : d;
};
const isValidPhone = (p) => /^\d{10}$/.test(p); // India 10 digit. International chahiye to yahan badlo.

// DB me purane format (+91, spaces, dashes) me saved phone bhi match karne ke liye regex
const phoneRegex = (p10) =>
  new RegExp("^\\D*(?:(?:\\+?91|0)\\D*)?" + p10.split("").join("\\D*") + "\\D*$");

// Single-process lock: check + insert ke beech dusra request na ghus sake
let lockChain = Promise.resolve();
const withLock = (fn) => {
  const run = lockChain.then(fn);
  lockChain = run.catch(() => {});
  return run;
};

/* ---------- Guard wrapper ---------- */

const guard =
  (fn, { admin = false } = {}) =>
  async (req, res) => {
    if (!req.user?._id) return fail(res, 401, "User not authenticated");
    if (admin && !isAdmin(req.user)) return fail(res, 403, "Access denied");
    try {
      await fn(req, res);
    } catch (err) {
      if (err?.name === "ValidationError" || err?.name === "CastError") return fail(res, 400, "Invalid data");
      console.error(`[${fn.name || "leadController"}]`, err);
      return fail(res, 500, "Server error"); // internal error text client ko nahi jata
    }
  };

// Counselor ko sirf apni leads. Admin ko sab.
const scopeFilter = (user) => (isAdmin(user) ? {} : { assignedTo: oid(user._id) });

// Counselor ko sirf wahi history dikhegi jo lead uske paas aane ke BAAD bani.
// (Transfer/assign se pehle ki entries pichle counselor ki hoti hain.)
// assignedAt jinme nahi hai (purani leads) unki poori history dikhegi.
const canSeeHistoryEntry = (h, lead, user) => {
  if (isAdmin(user)) return true;
  if (!lead.assignedAt) return true;
  return new Date(h.date) >= new Date(lead.assignedAt);
};

/* ---------- Date helpers (IST) ---------- */

const parseIST = (d, end = false) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str(d))) return null;
  return new Date(`${d}T${end ? "23:59:59.999" : "00:00:00"}+05:30`);
};
const todayIST = () =>
  new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())}T00:00:00+05:30`);

// dateType: assigned (default) | activity | created | remark
const DATE_TYPES = ["assigned", "activity", "created", "remark"];
const DATE_FIELDS = { activity: "lastFollowUpAt", created: "createdAt" };

const applyDateFilter = (query, params, user, defaultType = "assigned") => {
  const { date, fromDate, toDate } = params;
  const dateType = DATE_TYPES.includes(str(params.dateType)) ? str(params.dateType) : defaultType;
  const from = parseIST(date || fromDate);
  const to = parseIST(date || toDate, true);
  if (!from && !to) return null;

  const range = {};
  if (from) range.$gte = from;
  if (to) range.$lte = to;
  const and = (cond) => {
    query.$and = [...(query.$and || []), cond];
  };

  if (dateType === "remark") {
    if (isAdmin(user)) {
      query.followUpHistory = { $elemMatch: { date: range } };
    } else {
      // counselor: sirf assignedAt ke baad wali entries count hon
      const conds = [{ $gte: ["$$h.date", { $ifNull: ["$assignedAt", new Date(0)] }] }];
      if (from) conds.push({ $gte: ["$$h.date", from] });
      if (to) conds.push({ $lte: ["$$h.date", to] });
      and({
        $expr: {
          $gt: [
            { $size: { $filter: { input: { $ifNull: ["$followUpHistory", []] }, as: "h", cond: { $and: conds } } } },
            0,
          ],
        },
      });
    }
  } else if (dateType === "assigned") {
    // purani leads jinme assignedAt nahi hai, unke liye createdAt fallback
    and({ $or: [{ assignedAt: range }, { assignedAt: null, createdAt: range }] });
  } else {
    query[DATE_FIELDS[dateType]] = range;
  }
  return { from, to, dateType };
};

const serializeLead = (lead, user, range = null) => {
  let history = (lead.followUpHistory || []).filter((h) => canSeeHistoryEntry(h, lead, user));
  if (range) {
    history = history.filter((h) => {
      const d = new Date(h.date);
      return (!range.from || d >= range.from) && (!range.to || d <= range.to);
    });
  }
  return {
    ...lead,
    followUpHistory: history,
    remarkCount: history.length,
    historyByDate: groupHistoryByDate(history),
    createdAtIST: toIST(lead.createdAt),
    updatedAtIST: toIST(lead.updatedAt),
    lastFollowUpAtIST: toIST(lead.lastFollowUpAt),
  };
};

const VALID_SOURCES = ["Website Inquiry", "Website Registration", "Manual Upload", "Imported Lead", "Referral", "Campaign", "Other"];
const MAX_PAGE = 500;

// Counselor sirf ye fields edit kar sakta hai.
const COUNSELOR_EDITABLE = [
  "status", "remark", "action", "followUpDate", "reminderDate", "reminderTime",
  "name", "email", "course", "city", "state", "branch", "universityName",
  "referralName", "studentName", "referralMobile",
];
const ADMIN_EDITABLE = [...COUNSELOR_EDITABLE, "phone", "source", "assignedTo"];
const CREATE_FIELDS = [
  "name", "email", "course", "city", "state", "referralName", "studentName",
  "referralMobile", "branch", "universityName", "remark", "action",
  "followUpDate", "reminderDate", "reminderTime",
];

/* =====================================================
   LEADS
===================================================== */

export const getLeads = guard(async function getLeads(req, res) {
  const user = req.user;
  const { page = 1, limit, searchTerm, status, counselorId, unassignedOnly } = req.query;
  const query = {};

  if (status) query.status = str(status);

  if (isAdmin(user)) {
    if (counselorId) {
      if (!mongoose.isValidObjectId(counselorId)) return fail(res, 400, "Invalid counselorId");
      query.assignedTo = oid(counselorId);
    }
    if (unassignedOnly === "true") query.assignedTo = null; // null: missing + null dono match
  } else {
    query.assignedTo = oid(user._id); // FORCE: client param ignore
  }

  if (searchTerm) {
    const s = escapeRegex(str(searchTerm).trim());
    query.$or = [
      { name: { $regex: s, $options: "i" } },
      { phone: { $regex: s, $options: "i" } },
      { city: { $regex: s, $options: "i" } },
    ];
  }

  const range = applyDateFilter(query, req.query, user);

  const all = limit === "all";
  const pageSize = all ? 0 : Math.min(parseInt(limit) || 40, MAX_PAGE);
  const pageNum = Math.max(parseInt(page) || 1, 1);

  // allowDiskUse: updatedAt par index nahi hai, badi collection me in-memory sort limit se 500 error aata tha
  let leadsQuery = Lead.find(query)
    .populate("assignedTo", "name email")
    .sort({ updatedAt: -1, _id: -1 })
    .allowDiskUse(true);
  if (!all) leadsQuery = leadsQuery.skip((pageNum - 1) * pageSize).limit(pageSize);

  const [rawLeads, total, statusStats] = await Promise.all([
    leadsQuery.lean(),
    Lead.countDocuments(query),
    Lead.aggregate([{ $match: query }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);

  const histRange = range?.dateType === "remark" ? range : null;
  res.json({
    success: true,
    total,
    data: rawLeads.map((l) => serializeLead(l, user, histRange)),
    stats: statusStats,
    totalPages: all ? 1 : Math.ceil(total / pageSize) || 1,
    currentPage: pageNum,
  });
});

export const getLead = guard(async function getLead(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid lead id");

  // Ownership DB query me hi: dusre ki lead ho to 404 (existence bhi leak nahi hota)
  const lead = await Lead.findOne({ _id: req.params.id, ...scopeFilter(req.user) }).lean();
  if (!lead) return fail(res, 404, "Lead not found");

  res.json({ success: true, data: serializeLead(lead, req.user) });
});

// Lead Scheduler / Cleanup page ke liye: counselor-wise + status-wise count (server par hi group)
export const getLeadStatusSummary = guard(
  async function getLeadStatusSummary(req, res) {
    const rows = await Lead.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: { c: "$assignedTo", s: "$status" },
          count: { $sum: 1 },
          name: { $first: "$assignedToName" },
        },
      },
    ]);

    const map = {};
    for (const r of rows) {
      const cid = String(r._id.c);
      map[cid] ||= { counselorId: cid, name: r.name || "", statusCounts: {}, total: 0 };
      if (!map[cid].name && r.name) map[cid].name = r.name;
      const s = r._id.s || "New";
      map[cid].statusCounts[s] = (map[cid].statusCounts[s] || 0) + r.count;
      map[cid].total += r.count;
    }
    res.json({ success: true, data: Object.values(map) });
  },
  { admin: true }
);

// Daily report: kisi ek din (IST) me counselor-wise kitni leads ASSIGN hui
export const getDailyAssignedSummary = guard(
  async function getDailyAssignedSummary(req, res) {
    const day = str(req.query.date);
    const from = parseIST(day);
    const to = parseIST(day, true);
    if (!from) return fail(res, 400, "date must be YYYY-MM-DD");
    const range = { $gte: from, $lte: to };

    const rows = await Lead.aggregate([
      {
        $match: {
          assignedTo: { $ne: null },
          // purani leads (assignedAt nahi) ke liye createdAt fallback
          $or: [{ assignedAt: range }, { assignedAt: null, createdAt: range }],
        },
      },
      { $group: { _id: "$assignedTo", total: { $sum: 1 }, name: { $first: "$assignedToName" } } },
      { $sort: { total: -1 } },
    ]);

    res.json({
      success: true,
      date: day,
      data: rows.map((r) => ({ counselorId: String(r._id), name: r.name || "", total: r.total })),
    });
  },
  { admin: true }
);

// Ek counselor ki leads delete: poori ya (date di ho to) us din assign hui. Ek hi request, server par.
export const deleteCounselorLeads = guard(
  async function deleteCounselorLeads(req, res) {
    const { counselorId, date, status } = req.query;
    if (!counselorId || !mongoose.isValidObjectId(counselorId)) return fail(res, 400, "Valid counselorId required");

    const filter = { assignedTo: oid(counselorId) };
    if (status) filter.status = str(status);

    if (date) {
      const from = parseIST(str(date));
      const to = parseIST(str(date), true);
      if (!from) return fail(res, 400, "date must be YYYY-MM-DD");
      const range = { $gte: from, $lte: to };
      filter.$or = [{ assignedAt: range }, { assignedAt: null, createdAt: range }];
    }

    const result = await Lead.deleteMany(filter);
    res.json({
      success: true,
      deleted: result.deletedCount,
      message: `${result.deletedCount} leads deleted successfully`,
    });
  },
  { admin: true }
);

export const createLead = guard(async function createLead(req, res) {
  const user = req.user;
  const b = req.body || {};

  const phone = normalizePhone(b.phone);
  if (!isValidPhone(phone)) return fail(res, 400, "Valid 10 digit phone number required");

  const source = VALID_SOURCES.includes(b.source) ? b.source : "Manual Upload";

  // Poora check + insert lock ke andar: same time par 2 request same phone nahi bana sakti
  const result = await withLock(async () => {
    const dup = await Lead.findOne({ phone: phoneRegex(phone) }).select("assignedToName").lean();
    if (dup) return { dup };

    let assignedTo = null;
    let assignedToName = "";

    if (!isAdmin(user)) {
      assignedTo = user._id; // counselor ki banayi lead hamesha usi ki
      assignedToName = user.name || "";
    } else if (b.assignedTo) {
      if (!mongoose.isValidObjectId(b.assignedTo)) return { error: [400, "Invalid assignedTo"] };
      const c = await Counselor.findById(b.assignedTo).select("name");
      if (!c) return { error: [404, "Counselor not found"] };
      assignedTo = c._id;
      assignedToName = c.name;
    } else {
      const config = await getAssignmentConfig();
      if (config.autoAssignOnCreate) {
        const a = await autoAssignLead({ state: b.state, city: b.city, course: b.course, universityName: b.universityName, leadScore: 0 });
        if (a) {
          assignedTo = a.counselorId;
          assignedToName = a.counselorName;
        }
      }
    }

    const lead = await Lead.create({
      ...pick(b, CREATE_FIELDS),
      phone,
      followUpHistory: [],
      source,
      assignedTo,
      assignedToName,
      assignedAt: assignedTo ? new Date() : null,
    });
    return { lead, assignedTo };
  });

  if (result.error) return fail(res, ...result.error);
  if (result.dup) {
    return fail(
      res,
      409,
      isAdmin(user)
        ? `Lead already exists (assigned to: ${result.dup.assignedToName || "Unassigned"})`
        : "Ye lead pehle se system me maujood hai" // counselor ko kisi aur ka naam nahi
    );
  }

  const { lead, assignedTo } = result;
  if (assignedTo && isAdmin(user)) {
    notifyCounselor(assignedTo, {
      type: "lead_assigned",
      title: "New Lead Assigned",
      message: `${lead.name || "A new lead"}${lead.course ? ` (${lead.course})` : ""} has been assigned to you.`,
      lead: lead._id,
    });
  }

  res.json({ success: true, data: lead });
});

export const updateLead = guard(async function updateLead(req, res) {
  const user = req.user;
  const admin = isAdmin(user);
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid lead id");

  // Ownership check: counselor ke liye dusre ki lead "not found"
  const scope = { _id: req.params.id, ...scopeFilter(user) };
  const existing = await Lead.findOne(scope);
  if (!existing) return fail(res, 404, "Lead not found");

  // WHITELIST: followUpHistory, leadScore, assignedAt, firstResponseAt etc. client se kabhi nahi aate
  const updates = pick(req.body || {}, admin ? ADMIN_EDITABLE : COUNSELOR_EDITABLE);
  const now = new Date();

  // Phone change (admin only) -> duplicate check
  if ("phone" in updates) {
    const p = normalizePhone(updates.phone);
    if (!isValidPhone(p)) return fail(res, 400, "Valid 10 digit phone number required");
    const clash = await Lead.exists({ _id: { $ne: existing._id }, phone: phoneRegex(p) });
    if (clash) return fail(res, 409, "Is phone number ki dusri lead already maujood hai");
    updates.phone = p;
  }

  // Reassign (admin only)
  let reassignedTo = null;
  if ("assignedTo" in updates) {
    if (updates.assignedTo) {
      if (!mongoose.isValidObjectId(updates.assignedTo)) return fail(res, 400, "Invalid assignedTo");
      const c = await Counselor.findById(updates.assignedTo).select("name");
      if (!c) return fail(res, 404, "Counselor not found");
      updates.assignedToName = c.name;
    } else {
      updates.assignedTo = null;
      updates.assignedToName = "";
    }
    if (String(updates.assignedTo || "") !== String(existing.assignedTo || "")) {
      updates.assignedAt = now;
      reassignedTo = updates.assignedTo;
    }
  }

  const touchesFollowUp = "status" in updates || "remark" in updates || "action" in updates;

  // History: sirf append (purani history safe)
  let historyEntry = null;
  if (touchesFollowUp && (updates.remark || updates.status)) {
    historyEntry = {
      date: now,
      remark: updates.remark ?? existing.remark ?? "",
      status: updates.status ?? existing.status ?? "New",
    };
  }

  // Response-time / follow-up timestamps sirf counselor ke kaam se
  if (!admin && touchesFollowUp) {
    if (!existing.firstResponseAt) updates.firstResponseAt = now;
    updates.lastFollowUpAt = now;
    updates.firedAutomationSteps = [];
  }

  if ("status" in updates) {
    if (LOST_STATUSES.includes(updates.status) && existing.status !== updates.status) {
      updates.lostReason = updates.remark?.trim() ? updates.remark : updates.status;
    } else if (!LOST_STATUSES.includes(updates.status)) {
      updates.lostReason = null;
    }
    const isTerminal = updates.status === ADMITTED_STATUS || LOST_STATUSES.includes(updates.status);
    if (isTerminal && existing.status !== updates.status && !existing.resolvedAt) updates.resolvedAt = now;
    else if (!isTerminal) updates.resolvedAt = null;
  }

  const payload = { $set: updates };
  if (historyEntry) payload.$push = { followUpHistory: historyEntry };

  // Atomic: filter me scope dobara, taaki race condition me bhi dusre ki lead edit na ho
  const updated = await Lead.findOneAndUpdate(scope, payload, { new: true, runValidators: true });
  if (!updated) return fail(res, 404, "Lead not found");

  if (reassignedTo) {
    notifyCounselor(reassignedTo, {
      type: "lead_assigned",
      title: "New Lead Assigned",
      message: `${updated.name || "A lead"}${updated.course ? ` (${updated.course})` : ""} has been assigned to you.`,
      lead: updated._id,
    });
  }

  res.json({ success: true, data: serializeLead(updated.toObject(), user) });
});

export const deleteLead = guard(
  async function deleteLead(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid lead id");
    await Lead.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Lead deleted" });
  },
  { admin: true }
);

export const bulkDeleteLeads = guard(
  async function bulkDeleteLeads(req, res) {
    const { status, counselorId } = req.query;
    if (!status || !counselorId) return fail(res, 400, "Status and Counselor ID are required");
    if (!mongoose.isValidObjectId(counselorId)) return fail(res, 400, "Invalid counselorId");

    const result = await Lead.deleteMany({ status: str(status), assignedTo: oid(counselorId) });
    res.json({ success: true, message: `${result.deletedCount} leads deleted successfully` });
  },
  { admin: true }
);

/* =====================================================
   UPLOAD EXCEL (admin only, duplicate-proof)
===================================================== */

export const uploadLeads = guard(
  async function uploadLeads(req, res) {
    if (!req.file) return fail(res, 400, "File required");

    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheet = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);

    const normalizeRow = (row) => {
      const out = {};
      for (const key of Object.keys(row)) out[key.trim().toLowerCase().replace(/\s+/g, "")] = row[key];
      return out;
    };
    const get = (row, ...variants) => {
      for (const v of variants) {
        const key = v.trim().toLowerCase().replace(/\s+/g, "");
        if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== "") {
          return String(row[key]).trim();
        }
      }
      return "";
    };

    const batchSource = VALID_SOURCES.includes(req.body?.source) ? req.body.source : null;

    let skippedInvalid = 0;
    let skippedInFile = 0;
    const unique = new Map(); // normalized phone -> lead (file ke andar duplicates yahin rukte hain)

    for (const rawRow of sheet) {
      const l = normalizeRow(rawRow);
      const phone = normalizePhone(get(l, "phone", "phoneno", "phone no", "mobile", "mobileno", "mobile no", "contact", "contactno"));
      if (!isValidPhone(phone)) {
        skippedInvalid++;
        continue;
      }
      if (unique.has(phone)) {
        skippedInFile++;
        continue;
      }
      const rowSource = get(l, "source", "leadsource", "lead source");
      unique.set(phone, {
        name: get(l, "name", "fullname", "full name", "studentname", "student name") || "Unknown",
        phone,
        email: get(l, "email", "emailid", "email id", "email address"),
        course: get(l, "course", "program", "programme", "stream"),
        city: get(l, "city", "location", "address", "district"),
        state: get(l, "state", "region"),
        referralName: get(l, "referralname", "referral name", "referral", "referredby", "referred by"),
        studentName: get(l, "studentname", "student name", "student"),
        referralMobile: get(l, "referralmobile", "referral mobile", "referralphone", "referral phone"),
        branch: get(l, "branch", "centre", "center"),
        universityName: get(l, "universityname", "university name", "university", "college", "collegename", "college name"),
        remark: get(l, "remark", "remarks", "note", "notes", "comment", "comments"),
        action: get(l, "action", "actions", "nextstep", "next step"),
        status: "New",
        source: VALID_SOURCES.includes(rowSource) ? rowSource : batchSource || "Imported Lead",
        followUpHistory: [],
      });
    }

    if (!unique.size) {
      return fail(res, 400, "No valid leads found. Check that your Excel has a 10 digit 'phone' column.");
    }

    const autoAssign = req.body?.autoAssign === "true" || req.body?.autoAssign === true;

    const out = await withLock(async () => {
      // DB ke saare existing phones (kisi bhi format me) memory me normalize karke Set banao
      const existingSet = new Set();
      for await (const d of Lead.find({}).select("phone").lean().cursor()) {
        existingSet.add(normalizePhone(d.phone));
      }

      const fresh = [...unique.entries()].filter(([p]) => !existingSet.has(p)).map(([, lead]) => lead);
      const skippedExisting = unique.size - fresh.length;
      if (!fresh.length) return { inserted: 0, skippedExisting, fresh: 0, countByCounselor: {} };

      const countByCounselor = {};
      if (autoAssign) {
        for (const lead of fresh) {
          const a = await autoAssignLead(lead);
          if (a) {
            lead.assignedTo = a.counselorId;
            lead.assignedToName = a.counselorName;
            lead.assignedAt = new Date();
            countByCounselor[a.counselorId] = (countByCounselor[a.counselorId] || 0) + 1;
          }
        }
      }

      let inserted = 0;
      try {
        inserted = (await Lead.insertMany(fresh, { ordered: false })).length;
      } catch (err) {
        if (err?.writeErrors || err?.insertedDocs || /BulkWriteError/.test(err?.name || "")) {
          inserted = err.insertedDocs?.length ?? err.result?.insertedCount ?? err.result?.nInserted ?? 0;
        } else {
          throw err;
        }
      }
      return { inserted, skippedExisting, fresh: fresh.length, countByCounselor };
    });

    Object.entries(out.countByCounselor).forEach(([counselorId, count]) => {
      notifyCounselor(counselorId, {
        type: "lead_assigned",
        title: "New Leads Assigned",
        message: `${count} new lead${count > 1 ? "s" : ""} from a bulk upload ${count > 1 ? "have" : "has"} been assigned to you.`,
        meta: { count },
      });
    });

    res.json({
      success: true,
      total: out.inserted,
      skippedInvalid,
      skippedInFile,
      skippedExisting: out.skippedExisting,
      skipped: skippedInvalid + skippedInFile + out.skippedExisting + (out.fresh - out.inserted),
    });
  },
  { admin: true }
);

/* =====================================================
   ASSIGN / TRANSFER (admin only)
===================================================== */

export const assignSelectedLeads = guard(
  async function assignSelectedLeads(req, res) {
    const { leadIds, assignments } = req.body || {};
    if (!Array.isArray(leadIds) || !leadIds.length || !assignments || typeof assignments !== "object") {
      return fail(res, 400, "leadIds & assignments required");
    }
    if (!leadIds.every((id) => mongoose.isValidObjectId(id))) return fail(res, 400, "Invalid leadIds");

    // Sirf wahi leads lo jo abhi unassigned hain
    const pool = (await Lead.find({ _id: { $in: leadIds }, assignedTo: null }).select("_id").lean()).map((l) => String(l._id));
    const shuffled = pool.sort(() => Math.random() - 0.5);

    for (const [counselorId, rawCount] of Object.entries(assignments)) {
      const count = parseInt(rawCount);
      if (!count || count <= 0 || !mongoose.isValidObjectId(counselorId)) continue;

      const counselor = await Counselor.findById(counselorId).select("name");
      if (!counselor) continue;

      const selected = shuffled.splice(0, count);
      if (!selected.length) break;

      const result = await Lead.updateMany(
        { _id: { $in: selected }, assignedTo: null },
        { $set: { assignedTo: counselor._id, assignedToName: counselor.name, assignedAt: new Date() } }
      );

      if (result.modifiedCount > 0) {
        notifyCounselor(counselor._id, {
          type: "lead_assigned",
          title: "New Leads Assigned",
          message: `${result.modifiedCount} new lead${result.modifiedCount > 1 ? "s" : ""} ${result.modifiedCount > 1 ? "have" : "has"} been assigned to you.`,
          meta: { count: result.modifiedCount },
        });
      }
    }

    const todayAssigned = await Lead.countDocuments({ assignedTo: { $ne: null }, assignedAt: { $gte: todayIST() } });
    res.json({ success: true, message: "Leads assigned successfully", todayAssigned });
  },
  { admin: true }
);

export const transferLeads = guard(
  async function transferLeads(req, res) {
    const { fromCounselorId, toCounselorId, status, targetDate, month, year, count, dateField = "createdAt" } = req.body || {};

    if (!fromCounselorId || !toCounselorId) return fail(res, 400, "fromCounselorId and toCounselorId are required");
    if (![fromCounselorId, toCounselorId].every((i) => mongoose.isValidObjectId(i))) return fail(res, 400, "Invalid counselor id");
    if (String(fromCounselorId) === String(toCounselorId)) return fail(res, 400, "fromCounselorId and toCounselorId cannot be the same");
    if (!["createdAt", "assignedAt", "lastFollowUpAt", "updatedAt"].includes(dateField)) return fail(res, 400, "Invalid dateField");
    if (!targetDate && !(month && year)) return fail(res, 400, "Provide either targetDate (day-wise) OR month & year (month-wise)");

    const toCounselor = await Counselor.findById(toCounselorId);
    if (!toCounselor) return fail(res, 404, "Target counselor (toCounselorId) not found");

    let startIST, endIST;
    if (targetDate) {
      startIST = parseIST(targetDate);
      endIST = parseIST(targetDate, true);
      if (!startIST) return fail(res, 400, "targetDate must be YYYY-MM-DD");
    } else {
      const m = parseInt(month);
      const y = parseInt(year);
      if (!(m >= 1 && m <= 12) || !(y > 2000)) return fail(res, 400, "Invalid month/year");
      const mm = String(m).padStart(2, "0");
      startIST = new Date(`${y}-${mm}-01T00:00:00+05:30`);
      const nm = String(m === 12 ? 1 : m + 1).padStart(2, "0");
      endIST = new Date(new Date(`${m === 12 ? y + 1 : y}-${nm}-01T00:00:00+05:30`).getTime() - 1);
    }

    const query = { assignedTo: oid(fromCounselorId), [dateField]: { $gte: startIST, $lte: endIST } };
    if (status) query.status = str(status);

    let leadsQuery = Lead.find(query).sort({ [dateField]: 1 });
    const parsedCount = parseInt(count);
    if (parsedCount > 0) leadsQuery = leadsQuery.limit(parsedCount);

    const matched = await leadsQuery.select("_id status").lean();
    if (!matched.length) {
      return res.json({ success: true, message: "No matching leads found to transfer", totalTransferred: 0, statusBreakdown: [] });
    }

    const leadIds = matched.map((l) => l._id);
    const result = await Lead.updateMany(
      { _id: { $in: leadIds }, assignedTo: oid(fromCounselorId) }, // race-safe
      { $set: { assignedTo: toCounselor._id, assignedToName: toCounselor.name, assignedAt: new Date() } }
    );

    if (result.modifiedCount > 0) {
      notifyCounselor(toCounselor._id, {
        type: "lead_assigned",
        title: "Leads Transferred To You",
        message: `${result.modifiedCount} lead${result.modifiedCount > 1 ? "s" : ""} ${result.modifiedCount > 1 ? "have" : "has"} been transferred to you.`,
        meta: { count: result.modifiedCount },
      });
    }

    const breakdown = matched.reduce((acc, l) => {
      const k = l.status || "Unknown";
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {});

    res.json({
      success: true,
      message: `${result.modifiedCount} leads transferred successfully`,
      from: fromCounselorId,
      to: { id: toCounselor._id, name: toCounselor.name },
      mode: targetDate ? "day-wise" : "month-wise",
      range: targetDate ? { targetDate } : { month, year },
      statusFilter: status || "all",
      totalTransferred: result.modifiedCount,
      statusBreakdown: Object.entries(breakdown).map(([s, c]) => ({ status: s, count: c })),
    });
  },
  { admin: true }
);

/* =====================================================
   COUNSELOR-WISE LEADS (counselor = sirf apni)
===================================================== */

export const getLeadsByCounselorId = guard(async function getLeadsByCounselorId(req, res) {
  const user = req.user;
  const { page = 1, limit = 30, searchTerm, status } = req.query;

  let id;
  if (isAdmin(user)) {
    id = req.query.id;
    if (!id) return fail(res, 400, "Counselor ID is required");
    if (!mongoose.isValidObjectId(id)) return fail(res, 400, "Invalid counselor id");
  } else {
    id = String(user._id); // counselor: hamesha khud
    if (req.query.id && String(req.query.id) !== id) return fail(res, 403, "Access denied");
  }

  const query = { assignedTo: oid(id) };
  if (status) query.status = str(status);

  if (searchTerm) {
    const s = escapeRegex(str(searchTerm).trim());
    query.$or = [
      { name: { $regex: s, $options: "i" } },
      { phone: { $regex: s, $options: "i" } },
      { city: { $regex: s, $options: "i" } },
    ];
  }

  const range = applyDateFilter(query, req.query, user);

  const all = limit === "all";
  const pageSize = all ? 0 : Math.min(parseInt(limit) || 30, MAX_PAGE);
  const pageNum = Math.max(parseInt(page) || 1, 1);
  const todayStart = todayIST();

  const [rawLeads, total, statusStats, todayStats] = await Promise.all([
   Lead.find(query)
  .sort({ assignedAt: -1, createdAt: -1, _id: -1 })
      .allowDiskUse(true)
      .skip(all ? 0 : (pageNum - 1) * pageSize)
      .limit(all ? 0 : pageSize)
      .lean(),
    Lead.countDocuments(query),
    Lead.aggregate([{ $match: { assignedTo: oid(id) } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Lead.aggregate([
      { $match: { assignedTo: oid(id), lastFollowUpAt: { $gte: todayStart } } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const histRange = range?.dateType === "remark" ? range : null;
  res.json({
    success: true,
    total,
    data: rawLeads.map((l) => serializeLead(l, user, histRange)),
    stats: statusStats,
    todayStats,
    totalPages: all ? 1 : Math.ceil(total / pageSize) || 1,
    currentPage: pageNum,
  });
});

/* =====================================================
   DAILY REMARKS REPORT (counselor = sirf apni)
===================================================== */

export const getCounselorDailyReport = guard(async function getCounselorDailyReport(req, res) {
  const user = req.user;
  const targetDate = str(req.query.targetDate);
  const counselorId = isAdmin(user) ? str(req.query.counselorId) : String(user._id);

  if (!counselorId || !targetDate) return fail(res, 400, "Counselor ID and targetDate (YYYY-MM-DD) are required");
  if (!mongoose.isValidObjectId(counselorId)) return fail(res, 400, "Invalid counselor id");
  if (!isAdmin(user) && req.query.counselorId && String(req.query.counselorId) !== counselorId) {
    return fail(res, 403, "Access denied");
  }

  const startIST = parseIST(targetDate);
  const endIST = parseIST(targetDate, true);
  if (!startIST) return fail(res, 400, "targetDate must be YYYY-MM-DD");

  const dateRange = { $gte: startIST, $lte: endIST };

  const report = await Lead.aggregate([
    { $match: { assignedTo: oid(counselorId), "followUpHistory.date": dateRange } },
    { $unwind: "$followUpHistory" },
    {
      $match: {
        "followUpHistory.date": dateRange,
        // Lead assign hone ke BAAD ki entries hi is counselor ki maani jayengi
        $expr: { $gte: ["$followUpHistory.date", { $ifNull: ["$assignedAt", new Date(0)] }] },
      },
    },
    {
      $project: {
        _id: 1,
        leadName: "$name",
        leadPhone: "$phone",
        course: "$course",
        city: "$city",
        remarkAtThatTime: "$followUpHistory.remark",
        statusAtThatTime: "$followUpHistory.status",
        changedAt: "$followUpHistory.date",
      },
    },
    { $sort: { changedAt: -1 } },
  ]);

  const data = report.map((r) => ({ ...r, changedAtIST: toIST(r.changedAt) }));
  res.json({ success: true, date: targetDate, counselorId, totalRemarksChanged: data.length, data });
});

/* =====================================================
   ANALYTICS (counselor = sirf apna data)
===================================================== */

export const getLeadAnalytics = guard(async function getLeadAnalytics(req, res) {
  const filter = scopeFilter(req.user);
  applyDateFilter(filter, req.query, req.user, "created");

  const leads = await Lead.find(filter)
    .select("source status createdAt assignedAt firstResponseAt lastFollowUpAt lostReason leadScore")
    .lean();

  const totalLeads = leads.length;
  const admittedCount = leads.filter((l) => l.status === ADMITTED_STATUS).length;
  const overallConversionRate = totalLeads ? +((admittedCount / totalLeads) * 100).toFixed(2) : 0;

  const bySourceMap = {};
  leads.forEach((l) => {
    const src = l.source || "Website";
    bySourceMap[src] ||= { source: src, total: 0, admitted: 0 };
    bySourceMap[src].total += 1;
    if (l.status === ADMITTED_STATUS) bySourceMap[src].admitted += 1;
  });
  const bySource = Object.values(bySourceMap).map((s) => ({
    ...s,
    conversionRate: s.total ? +((s.admitted / s.total) * 100).toFixed(2) : 0,
  }));

  const funnel = {};
  leads.forEach((l) => {
    const st = l.status || "New";
    funnel[st] = (funnel[st] || 0) + 1;
  });

  const lost = {};
  leads
    .filter((l) => LOST_STATUSES.includes(l.status))
    .forEach((l) => {
      const r = l.lostReason || l.status;
      lost[r] = (lost[r] || 0) + 1;
    });

  const responded = leads.filter((l) => l.firstResponseAt);
  const avgFirstResponseMinutes = responded.length
    ? Math.round(responded.reduce((s, l) => s + (new Date(l.firstResponseAt) - new Date(l.createdAt)) / 60000, 0) / responded.length)
    : null;

  const open = leads.filter((l) => l.status !== ADMITTED_STATUS && !LOST_STATUSES.includes(l.status));
  const now = Date.now();
  const avgLeadAgeDays = open.length
    ? +(open.reduce((s, l) => s + (now - new Date(l.createdAt).getTime()) / 86400000, 0) / open.length).toFixed(1)
    : null;

  res.json({
    success: true,
    data: {
      totalLeads,
      admittedCount,
      overallConversionRate,
      avgFirstResponseMinutes,
      avgLeadAgeDays,
      bySource,
      statusFunnel: Object.entries(funnel).map(([status, count]) => ({ status, count })),
      lostReasons: Object.entries(lost).map(([reason, count]) => ({ reason, count })),
    },
  });
});

/* =====================================================
   SMART ASSIGNMENT (admin only)
===================================================== */

const notifyBulkAssignments = (countByCounselor, title) => {
  Object.entries(countByCounselor).forEach(([counselorId, count]) => {
    notifyCounselor(counselorId, {
      type: "lead_assigned",
      title,
      message: `${count} lead${count > 1 ? "s" : ""} ${count > 1 ? "have" : "has"} been assigned to you.`,
      meta: { count },
    });
  });
};

export const autoAssignSingleLead = guard(
  async function autoAssignSingleLead(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid lead id");
    const lead = await Lead.findById(req.params.id);
    if (!lead) return fail(res, 404, "Lead not found");

    const a = await autoAssignLead(lead.toObject());
    if (!a) return res.json({ success: false, message: "No eligible active counselor found for this lead right now." });

    lead.assignedTo = a.counselorId;
    lead.assignedToName = a.counselorName;
    lead.assignedAt = new Date();
    await lead.save();

    notifyCounselor(a.counselorId, {
      type: "lead_assigned",
      title: "New Lead Assigned",
      message: `${lead.name || "A lead"}${lead.course ? ` (${lead.course})` : ""} has been assigned to you.`,
      lead: lead._id,
    });
    res.json({ success: true, data: lead });
  },
  { admin: true }
);

export const bulkAutoAssignUnassigned = guard(
  async function bulkAutoAssignUnassigned(req, res) {
    const unassigned = await Lead.find({ assignedTo: null }).limit(1000);
    let assignedCount = 0;
    const countByCounselor = {};

    for (const lead of unassigned) {
      const a = await autoAssignLead(lead.toObject());
      if (!a) continue;
      lead.assignedTo = a.counselorId;
      lead.assignedToName = a.counselorName;
      lead.assignedAt = new Date();
      await lead.save();
      assignedCount++;
      countByCounselor[a.counselorId] = (countByCounselor[a.counselorId] || 0) + 1;
    }

    notifyBulkAssignments(countByCounselor, "New Leads Assigned");
    res.json({
      success: true,
      message: `${assignedCount} of ${unassigned.length} unassigned leads were assigned.`,
      totalUnassigned: unassigned.length,
      assignedCount,
    });
  },
  { admin: true }
);

export const reassignLeadsFromInactiveCounselors = guard(
  async function reassignLeadsFromInactiveCounselors(req, res) {
    const inactiveIds = (await Counselor.find({ status: { $ne: "active" } }).select("_id")).map((c) => c._id);
    if (!inactiveIds.length) return res.json({ success: true, message: "No inactive counselors found.", reassignedCount: 0 });

    const stuck = await Lead.find({
      assignedTo: { $in: inactiveIds },
      status: { $nin: [ADMITTED_STATUS, ...LOST_STATUSES] },
    }).limit(1000);

    let reassignedCount = 0;
    const countByCounselor = {};
    for (const lead of stuck) {
      const a = await autoAssignLead(lead.toObject());
      if (!a) continue;
      lead.assignedTo = a.counselorId;
      lead.assignedToName = a.counselorName;
      lead.assignedAt = new Date();
      await lead.save();
      reassignedCount++;
      countByCounselor[a.counselorId] = (countByCounselor[a.counselorId] || 0) + 1;
    }

    notifyBulkAssignments(countByCounselor, "Leads Reassigned To You");
    res.json({
      success: true,
      message: `${reassignedCount} of ${stuck.length} leads stuck with inactive counselors were reassigned.`,
      totalStuck: stuck.length,
      reassignedCount,
    });
  },
  { admin: true }
);

/* =====================================================
   LEAD SCORING
===================================================== */

export const getLeadScoreDetail = guard(async function getLeadScoreDetail(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid lead id");
  const lead = await Lead.findOne({ _id: req.params.id, ...scopeFilter(req.user) });
  if (!lead) return fail(res, 404, "Lead not found");

  const result = await recalculateLeadScore(lead);
  res.json({ success: true, ...result, tierLabel: TIER_LABELS[result.tier] });
});

export const rescoreAllLeads = guard(
  async function rescoreAllLeads(req, res) {
    const result = await recalculateAllOpenLeadScores();
    res.json({ success: true, ...result });
  },
  { admin: true }
);

export const getScoreBreakdown = guard(async function getScoreBreakdown(req, res) {
  const filter = { status: { $nin: [ADMITTED_STATUS, ...LOST_STATUSES] }, ...scopeFilter(req.user) };
  const leads = await Lead.find(filter).select("leadScore").lean();

  const breakdown = { cold: 0, warm: 0, hot: 0, priority: 0 };
  leads.forEach((l) => {
    breakdown[getTierFromScore(l.leadScore || 0)] += 1;
  });
  res.json({ success: true, data: breakdown, total: leads.length });
});
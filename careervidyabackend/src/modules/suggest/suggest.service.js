// "Suggest me a university": questionnaire options from the catalog, submission (after OTP),
// CRM lead (new, or the student's open lead updated), and university recommendations built
// from real university ↔ course offerings, fees and eligibility.
import crypto from "node:crypto";
import Course from "../../../models/Admin/Course.js";
import University from "../../../models/Admin/University.js";
import Offering from "../../../models/Catalog/Offering.js";
import Specialization from "../../../models/Catalog/Specialization.js";
import Lead from "../../../models/counselor/Lead.js";
import UniversitySuggestion from "../../../models/counselor/UniversitySuggestion.js";
import { autoAssignLead, getAssignmentConfig } from "../../../utilities/leadAssignmentEngine.js";
import { notifyCounselor } from "../../../utilities/notifyCounselor.js";
import { contactClauses } from "../../../utilities/leadMatching.js";
import { cleanAuthSource, describePage } from "../../../utilities/authSource.js";
import { ADMITTED_STATUS, LOST_STATUSES } from "../../../constant/leadStatus.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { cache } from "../../common/services/cache.service.js";
import { logger } from "../../config/logger.js";
import { verifyVerificationToken } from "../otp/otp.controller.js";
import { channelStatus } from "../../common/services/messaging/index.js";
import { catalogService } from "../catalog/catalog.service.js";
import { BUDGETS, CURRENT_SALARIES, EXPECTED_SALARIES, EXPERIENCE, QUESTIONS, SCORES, TARGET_SALARIES, degreeView, pick } from "./suggest.options.js";

const PUBLISHED = { status: { $ne: "draft" } };
const SOURCE = "Suggest Me a University";
const OTP_PURPOSE = "lead";
const RESUBMIT_WINDOW_MS = 2 * 60 * 1000; // same student + course again within 2 min = the same submission

const newCode = () => {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = crypto.randomBytes(5).toString("base64url").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 6).padEnd(6, "X");
  return `SMU-${ymd}-${rand}`;
};

// SMS when Twilio is set up; until then the code goes to the student's email (which works live).
const otpChannel = () => {
  const c = channelStatus();
  return c.sms || c.twilioVerify ? "sms" : "email";
};

/** Which contact the OTP token was issued for: "sms" (mobile), "email", or null. */
const verifiedVia = (token, { mobile, email }) => {
  const ok = (to) => to && verifyVerificationToken(token, { to, purpose: OTP_PURPOSE });
  if ([mobile, `+91${mobile}`, `91${mobile}`].some(ok)) return "sms";
  if (ok(email)) return "email";
  return null;
};

const lastTen = (phone) => String(phone || "").replace(/\D/g, "").slice(-10);
const short = (name = "") => String(name).replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
const norm = (s = "") => short(s).toLowerCase().replace(/^online\s+/, "").replace(/[^a-z0-9]+/g, "");

/** Minimum % a university asks for this course, read from its eligibility rules / offering text. */
function requiredPercent(university, offering, courseName) {
  const texts = [];
  const target = norm(courseName);
  for (const c of university?.eligibility?.criteria || []) {
    const n = norm(c.courseName);
    if (n && target && (n.includes(target) || target.includes(n))) texts.push(c.requirement || "");
  }
  if (offering?.eligibility) texts.push(offering.eligibility);
  const nums = texts.flatMap((t) => [...String(t).matchAll(/(\d{2})(?:\.\d+)?\s*%/g)].map((m) => Number(m[1]))).filter((n) => n >= 33 && n <= 90);
  return nums.length ? Math.max(...nums) : null;
}

/** Universities for the answers: course (+ specialization), within budget first, eligibility checked. */
async function recommend({ course, specialization, budget, score }) {
  const base = { course: course.slug, ...(specialization && { specialization: specialization.slug }), limit: 60 };
  const within = await catalogService.listUniversities({ ...base, ...(budget.max != null && { feeMax: budget.max }), sort: "popular" });
  let rows = (within.data || []).map((u) => ({ ...u, withinBudget: true }));
  if (rows.length < 6) {
    // Too few within budget: add the nearest options above it, cheapest first, flagged as over budget.
    const all = await catalogService.listUniversities({ ...base, sort: "fees-asc" });
    const have = new Set(rows.map((r) => String(r._id)));
    rows = rows.concat((all.data || []).filter((u) => !have.has(String(u._id))).slice(0, 6 - rows.length).map((u) => ({ ...u, withinBudget: false })));
  }
  if (!rows.length) return [];

  const ids = rows.map((r) => r._id);
  const [unis, offers] = await Promise.all([
    University.find({ _id: { $in: ids } }).select("eligibility").lean(),
    Offering.find({ university: { $in: ids }, course: course._id }).select("university eligibility").lean(),
  ]);
  const uniById = new Map(unis.map((u) => [String(u._id), u]));
  const offerBy = new Map(offers.map((o) => [String(o.university), o]));
  const out = rows.map((r) => {
    const need = requiredPercent(uniById.get(String(r._id)), offerBy.get(String(r._id)), course.name);
    const eligible = need == null || !score || score.max >= need;
    return {
      ...r,
      fee: r.offering?.fees?.amount ?? null,
      requiredPercent: need,
      eligibility: eligible ? "" : `Asks for ${need}% — you selected ${score.label}`,
    };
  });
  // Within budget and eligible first; keep each group's order.
  const rank = (r) => (r.withinBudget ? 0 : 2) + (r.eligibility ? 1 : 0);
  return out.map((r, i) => [r, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([r]) => r).slice(0, 12);
}

const questionnaireForLead = (doc) => ({
  suggestion: doc._id,
  code: doc.code,
  degree: doc.degree?.label || "",
  course: doc.courseName,
  specialization: doc.helpMeDecide ? "Help me decide" : doc.specializationName || "",
  workingStatus: doc.working ? "Working" : "Not working",
  budget: doc.budget?.label || "",
  currentSalary: doc.currentSalary?.label || "",
  targetSalary: doc.targetSalary?.label || "",
  score: doc.score?.label || "",
  experience: doc.experience?.label || "",
  otpVerified: doc.phoneVerified || doc.emailVerified,
  otpChannel: doc.otpChannel || "",
  submittedAt: doc.createdAt,
});

const summaryLine = (doc) =>
  [
    `Suggest-me-a-university form (${doc.code})`,
    `${doc.courseName}${doc.specializationName ? ` · ${doc.specializationName}` : doc.helpMeDecide ? " · help me decide" : ""}`,
    `Budget ${doc.budget?.label || "-"}`,
    doc.working ? `Working · ${doc.experience?.label || ""} · now ${doc.currentSalary?.label || "-"} → target ${doc.targetSalary?.label || "-"}` : `Not working · expects ${doc.targetSalary?.label || "-"}`,
    `Score ${doc.score?.label || "-"}`,
  ].join(" | ");

/** New CRM lead, or the student's open lead brought up to date (never a duplicate lead). */
async function attachLead(doc, source) {
  const { name, mobile, email, city, state } = doc.contact;
  const universityName = doc.recommendations[0]?.name || "";
  const open = await Lead.findOne({ $or: contactClauses({ email, phone: mobile }), status: { $nin: [ADMITTED_STATUS, ...LOST_STATUSES] } })
    .select("_id name assignedTo")
    .lean();

  if (open) {
    await Lead.updateOne(
      { _id: open._id },
      {
        $set: { questionnaire: questionnaireForLead(doc), lastVisitedAt: new Date(), ...(doc.courseName && { course: doc.courseName }), ...(doc.specializationName && { branch: doc.specializationName }) },
        $push: { followUpHistory: { date: new Date(), remark: summaryLine(doc), status: "Questionnaire" } },
      }
    );
    if (open.assignedTo) {
      notifyCounselor(open.assignedTo, {
        type: "lead_revisited",
        title: "Lead Filled The University Questionnaire",
        message: `${open.name || name} (${doc.courseName}) asked for university suggestions${describePage(source)}.`,
        lead: open._id,
        meta: { page: source.page || "", code: doc.code },
      });
    }
    return { lead: open._id, isNew: false };
  }

  let assignedTo = null;
  let assignedToName = "";
  const config = await getAssignmentConfig();
  if (config.autoAssignOnCreate) {
    const a = await autoAssignLead({ city, course: doc.courseName, universityName, leadScore: 0 });
    if (a) ({ counselorId: assignedTo, counselorName: assignedToName } = a);
  }
  const lead = await Lead.create({
    name,
    phone: mobile,
    email,
    city,
    state,
    course: doc.courseName,
    branch: doc.specializationName || "",
    universityName,
    remark: summaryLine(doc),
    source: SOURCE,
    sourceDetails: source,
    questionnaire: questionnaireForLead(doc),
    status: "New",
    assignedTo,
    assignedToName,
    assignedAt: assignedTo ? new Date() : null,
  });
  if (assignedTo) {
    notifyCounselor(assignedTo, {
      type: "lead_assigned",
      title: "New Lead Assigned",
      message: `${name} (${doc.courseName}) asked for university suggestions${describePage(source)} and has been assigned to you.`,
      lead: lead._id,
    });
  }
  return { lead: lead._id, isNew: true };
}

const publicResult = (doc, recs) => ({
  code: doc.code,
  name: doc.contact?.name?.split(/\s+/)[0] || "",
  degree: doc.degree,
  course: { name: doc.courseName, slug: doc.courseSlug },
  specialization: doc.specializationName ? { name: doc.specializationName } : null,
  budget: doc.budget?.label || "",
  recommendations: recs,
});

export const suggestService = {
  /** Degrees (from course levels) → courses, plus the fixed answer choices. */
  async options() {
    const data = await cache.wrap("suggest:options:v2", 300, async () => {
      const [courses, offers, specs] = await Promise.all([
        Course.find(PUBLISHED).select("name slug category courseLogo duration tag").sort({ name: 1 }).lean(),
        Offering.aggregate([{ $match: { isActive: true } }, { $group: { _id: "$course", n: { $sum: 1 } } }]),
        Specialization.aggregate([{ $match: PUBLISHED }, { $group: { _id: "$course", n: { $sum: 1 } } }]),
      ]);
      const uni = new Map(offers.map((o) => [String(o._id), o.n]));
      const spc = new Map(specs.map((s) => [String(s._id), s.n]));
      const degrees = new Map();
      for (const c of courses) {
        const d = degreeView(c.category);
        if (!degrees.has(d.key)) degrees.set(d.key, { ...d, courses: [] });
        degrees.get(d.key).courses.push({
          _id: c._id, name: c.name, slug: c.slug, logo: c.courseLogo?.url || "", duration: c.duration || "", tag: c.tag || "",
          universities: uni.get(String(c._id)) || 0, specializations: spc.get(String(c._id)) || 0,
        });
      }
      const list = [...degrees.values()]
        .map((d) => ({ ...d, courses: d.courses.sort((a, b) => b.universities - a.universities || a.name.localeCompare(b.name)) }))
        .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
      return { degrees: list, questions: QUESTIONS };
    });
    return { ...data, otpChannel: otpChannel() };
  },

  async submit(input, { userAgent } = {}) {
    const mobile = lastTen(input.mobile);
    const via = verifiedVia(input.verificationToken, { mobile, email: input.email });
    if (!via)
      throw ApiError.badRequest("Your verification expired. Please verify with the OTP again.", { code: "OTP_REQUIRED" });

    // The same submission sent twice (double click, retry, refresh) returns the first result.
    if (input.requestId) {
      const again = await UniversitySuggestion.findOne({ requestId: input.requestId }).lean();
      if (again) return { ...publicResult(again, again.recommendations), duplicate: true };
    }

    const course = await Course.findOne({ slug: input.course, ...PUBLISHED }).select("name slug category").lean();
    if (!course) throw ApiError.badRequest("This course is not available any more. Please choose another one.");
    const recent = await UniversitySuggestion.findOne({ "contact.mobile": mobile, course: course._id, createdAt: { $gte: new Date(Date.now() - RESUBMIT_WINDOW_MS) } }).sort({ createdAt: -1 }).lean();
    if (recent) return { ...publicResult(recent, recent.recommendations), duplicate: true };

    const specialization = input.specialization
      ? await Specialization.findOne({ course: course._id, slug: input.specialization, ...PUBLISHED }).select("name slug").lean()
      : null;
    if (input.specialization && !specialization) throw ApiError.badRequest("Please choose the specialization again.");

    const budget = pick(BUDGETS, input.budget);
    const score = pick(SCORES, input.score);
    const working = input.working === "yes";
    const currentSalary = working ? pick(CURRENT_SALARIES, input.currentSalary) : null;
    const targetSalary = pick(working ? TARGET_SALARIES : EXPECTED_SALARIES, input.targetSalary);
    const experience = working ? pick(EXPERIENCE, input.experience) : pick(EXPERIENCE, "none");
    if (working && (!currentSalary || !experience || experience.key === "none")) throw ApiError.badRequest("Please answer the salary and experience questions.");
    if (!targetSalary) throw ApiError.badRequest("Please choose your target salary.");

    const recs = await recommend({ course, specialization, budget, score });
    const source = cleanAuthSource(input.source, userAgent);
    let doc;
    try {
      doc = await UniversitySuggestion.create({
        code: newCode(),
        requestId: input.requestId || undefined,
        degree: degreeView(course.category),
        course: course._id,
        courseName: course.name,
        courseSlug: course.slug,
        specialization: specialization?._id || null,
        specializationName: specialization?.name || "",
        helpMeDecide: !specialization,
        working,
        budget,
        currentSalary,
        targetSalary,
        score,
        experience,
        contact: { name: input.name, mobile, email: input.email || "", state: input.state || "", city: input.city || "" },
        phoneVerified: via === "sms",
        emailVerified: via === "email",
        otpChannel: via,
        verifiedAt: new Date(),
        recommendations: recs.map((r) => ({ university: r._id, name: r.name, slug: r.slug, fee: r.fee, withinBudget: r.withinBudget, eligibility: r.eligibility })),
        sourceDetails: source,
      });
    } catch (err) {
      if (err?.code === 11000 && input.requestId) {
        const again = await UniversitySuggestion.findOne({ requestId: input.requestId }).lean();
        if (again) return { ...publicResult(again, again.recommendations), duplicate: true };
      }
      throw err;
    }

    try {
      const { lead, isNew } = await attachLead(doc, source);
      await UniversitySuggestion.updateOne({ _id: doc._id }, { $set: { lead, leadIsNew: isNew } });
    } catch (err) {
      // The student still gets their suggestions; the record is kept for the CRM team to pick up.
      logger.error("Suggest: lead creation failed", { code: doc.code, err: err.message });
    }
    return publicResult(doc, recs);
  },

  /** Suggestions again by code (page refreshed after submitting). No contact details. */
  async result(code) {
    const doc = await UniversitySuggestion.findOne({ code }).lean();
    if (!doc) throw ApiError.notFound("These suggestions have expired. Please fill the form again.");
    const course = await Course.findById(doc.course).select("name slug").lean();
    const specialization = doc.specialization ? await Specialization.findById(doc.specialization).select("name slug").lean() : null;
    const score = doc.score?.key ? pick(SCORES, doc.score.key) : null;
    const recs = course ? await recommend({ course, specialization, budget: doc.budget || {}, score }) : doc.recommendations;
    return publicResult(doc, recs);
  },

  // ---------------------------------------------------------------- admin
  async list({ q, from, to, course, verified, page = 1, limit = 20 }) {
    const filter = {};
    if (q) {
      const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ "contact.name": rx }, { "contact.mobile": rx }, { "contact.email": rx }, { code: rx }, { courseName: rx }];
    }
    if (course) filter.courseSlug = course;
    if (verified === "yes") filter.phoneVerified = true;
    if (verified === "no") filter.phoneVerified = false;
    if (from || to) filter.createdAt = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(`${to}T23:59:59.999Z`) }) };
    const [rows, total] = await Promise.all([
      UniversitySuggestion.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate("lead", "status assignedToName").lean(),
      UniversitySuggestion.countDocuments(filter),
    ]);
    return { data: rows, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
  },

  async getById(id) {
    const doc = await UniversitySuggestion.findById(id).populate("lead", "status assignedToName source createdAt").lean();
    if (!doc) throw ApiError.notFound("Submission not found");
    return doc;
  },
};

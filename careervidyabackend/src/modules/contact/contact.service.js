import GetInTouch from "../../../models/Admin/getInTouch.js";
import Lead from "../../../models/counselor/Lead.js";
import { autoAssignLead, getAssignmentConfig } from "../../../utilities/leadAssignmentEngine.js";
import { notifyCounselor } from "../../../utilities/notifyCounselor.js";
import { getQueryConfirmationTemplate } from "../../../utilities/emailTemplates.js";
import { ADMITTED_STATUS, LOST_STATUSES } from "../../../constant/leadStatus.js";
import { messaging } from "../../common/services/messaging/index.js";
import { logger } from "../../config/logger.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { contactClauses } from "../../../utilities/leadMatching.js";
import { cleanAuthSource, describePage } from "../../../utilities/authSource.js";

// Every website inquiry also becomes a CRM lead (unless the person already has an open one).
const createLeadFromInquiry = async ({ name, city, course, branch, email, mobile, message }, source = {}) => {
  const open = await Lead.findOne({ $or: contactClauses({ email, phone: mobile }), status: { $nin: [ADMITTED_STATUS, ...LOST_STATUSES] } })
    .select("_id name assignedTo")
    .lean();
  if (open) {
    // Existing lead asked again: their counsellor should know.
    if (open.assignedTo) {
      notifyCounselor(open.assignedTo, {
        type: "lead_revisited",
        title: "Lead Sent A New Enquiry",
        message: `${open.name || name}${course ? ` (${course})` : ""} sent a new enquiry${describePage(source)}.`,
        lead: open._id,
        meta: { page: source.page || "" },
      });
    }
    return null;
  }

  let assignedTo = null;
  let assignedToName = "";
  const config = await getAssignmentConfig();
  if (config.autoAssignOnCreate) {
    const a = await autoAssignLead({ city, course, universityName: branch, leadScore: 0 });
    if (a) ({ counselorId: assignedTo, counselorName: assignedToName } = a);
  }

  const lead = await Lead.create({
    name,
    phone: mobile,
    email,
    course,
    city,
    universityName: branch,
    remark: message,
    source: "Website Inquiry",
    sourceDetails: source,
    status: "New",
    assignedTo,
    assignedToName,
    assignedAt: assignedTo ? new Date() : null,
  });

  if (assignedTo) {
    notifyCounselor(assignedTo, {
      type: "lead_assigned",
      title: "New Lead Assigned",
      message: `${name}${course ? ` (${course})` : ""} submitted a website inquiry${describePage(source)} and has been assigned to you.`,
      lead: lead._id,
    });
  }
  return lead;
};

export const contactService = {
  async create(body, userAgent) {
    const { source: rawSource, ...input } = body;
    const source = cleanAuthSource(rawSource, userAgent);
    const query = await GetInTouch.create(input);

    // Side effects never fail the visitor's submission.
    messaging.queue
      .email({ to: input.email, subject: "Thanks for Query! - Career Vidya", html: getQueryConfirmationTemplate(input.name) })
      .catch((err) => logger.warn("Query confirmation email failed", { err: err.message }));
    createLeadFromInquiry(input, source).catch((err) => logger.error("createLeadFromInquiry failed", { err: err.message }));

    return query;
  },

  list: () => GetInTouch.find().sort({ createdAt: -1 }).lean(),

  async remove(id) {
    const doc = await GetInTouch.findByIdAndDelete(id).lean();
    if (!doc) throw ApiError.notFound("Query not found");
  },
};

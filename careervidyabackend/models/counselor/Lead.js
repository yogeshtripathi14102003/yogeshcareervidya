import mongoose from "mongoose";

const LeadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String },
    course: { type: String },
    city: { type: String },
    state: { type: String },
    remark: { type: String },
    action: { type: String },
    referralName: { type: String },
    studentName: { type: String },
    referralMobile: { type: String },
    branch: { type: String },
    universityName: { type: String },

    source: {
      type: String,
      enum: ["Website Inquiry", "Website Registration", "Manual Upload", "Imported Lead", "Referral", "Campaign", "Other"],
      default: "Manual Upload",
    },
    // Coupon the student applied on the website (same snapshot as on the student).
    coupon: {
      code: { type: String, trim: true, uppercase: true, maxlength: 30 },
      couponId: { type: mongoose.Schema.Types.ObjectId, ref: "Coupon" },
      label: { type: String, trim: true, maxlength: 60 }, // "20% off (up to ₹5,000)" / "₹4,000 off"
      discountType: { type: String, enum: ["percentage", "flat"] },
      discountValue: { type: Number },
      maxDiscountAmount: { type: Number },
      course: { type: String, trim: true, maxlength: 200 },
      university: { type: String, trim: true, maxlength: 200 },
      universityId: { type: mongoose.Schema.Types.ObjectId, ref: "University" },
      validUntil: { type: Date },
      appliedAt: { type: Date },
    },
    // Page / campaign the lead came from (website sign-ups and enquiries).
    sourceDetails: {
    page: { type: String, trim: true, maxlength: 300 },        // page the form was submitted on, e.g. /course/online-mba
    pageTitle: { type: String, trim: true, maxlength: 200 },
    landingPage: { type: String, trim: true, maxlength: 300 }, // first page of that visit
    referrer: { type: String, trim: true, maxlength: 300 },    // site they came from (google.com, instagram…)
    utmSource: { type: String, trim: true, maxlength: 100 },
    utmMedium: { type: String, trim: true, maxlength: 100 },
    utmCampaign: { type: String, trim: true, maxlength: 150 },
    device: { type: String, enum: ["mobile", "tablet", "desktop", ""], default: "" },
  },
    assignedAt: { type: Date },
    firstResponseAt: { type: Date },
    lastFollowUpAt: { type: Date },
    lostReason: { type: String },
    leadScore: { type: Number, default: 0 },
    resolvedAt: { type: Date },
    lastVisitedAt: { type: Date },
    firedAutomationSteps: { type: [String], default: [] },

    status: {
      type: String,
      enum: [
        "New", "Not Interested", "Details Shared", "Follow-up",
        "Hot Lead", "University Issue", "Fee Issue", "Distance Issue",
        "Language Issue", "Not Picked", "Admission Done",
      ],
      default: "New",
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Counselor",
    },
    assignedToName: { type: String },
    followUpDate: { type: Date },
    reminderDate: { type: String },
    reminderTime: { type: String },
    followUpHistory: [
      {
        date: { type: Date, default: Date.now },
        remark: String,
        status: String,
      },
    ],
  },
  { timestamps: true }
);

// 🔥 PERFORMANCE OPTIMIZATION (INDEXES) 🔥
LeadSchema.index({ createdAt: -1 });
LeadSchema.index({ assignedTo: 1 });
LeadSchema.index({ status: 1 });
LeadSchema.index({ phone: 1 });
LeadSchema.index({ state: 1 });
LeadSchema.index({ city: 1 });
LeadSchema.index({ "followUpHistory.date": -1 }); // ✅ NEW: daily report fast

export default mongoose.model("Lead", LeadSchema);
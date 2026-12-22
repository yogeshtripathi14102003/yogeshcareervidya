import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      unique: true, // ✅ MongoDB index handles uniqueness automatically
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    },

    mobileNumber: {
      type: String,
      match: /^[0-9]{10,15}$/,
    },

    state: {
      type: String,
      trim: true,
    },

    city: {
      type: String,
      trim: true,
    },

    addresses: {
      type: String,
      trim: true,
    },

    course: {
      type: String,
      trim: true,
    },

    branch: {
      type: String,
      trim: true,
    },

    specialization: {
      type: String,
      trim: true,
    },

    dob: {
      type: Date,
    },

    subsidyCoupon: {
      type: String,
      trim: true,
      uppercase: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    gender: {
      type: String,
      enum: ["male", "female", "other"],
      default: "other",
    },

    role: {
      type: String,
      enum: ["user", "admin", "subadmin"],
      default: "user",
    },

    permissions: {
      type: [String],
      default: [],
    },

    isSystemAdmin: {
      type: Boolean,
      default: false,
    },

    oauthId: {
      type: String,
    },

    lastActivity: {
      type: Date,
      default: null,
    },

    // University the student is interested in (picked in the sign-up form or taken from their coupon).
    interestedUniversity: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: "University" },
      name: { type: String, trim: true, maxlength: 200 },
      slug: { type: String, trim: true, maxlength: 200 },
    },

    // Coupon the student applied (at sign-up or later from the coupons page).
    // A snapshot, so the discount shown stays the same even if the coupon is edited;
    // the real discount is still checked/redeemed at admission time.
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

    // Where the student signed up (page, campaign, referrer) — set once at registration.
    signupSource: {
      page: { type: String, trim: true, maxlength: 300 },        // page the form was submitted on, e.g. /course/online-mba
      pageTitle: { type: String, trim: true, maxlength: 200 },
      landingPage: { type: String, trim: true, maxlength: 300 }, // first page of that visit
      referrer: { type: String, trim: true, maxlength: 300 },    // site they came from (google.com, instagram…)
      utmSource: { type: String, trim: true, maxlength: 100 },
      utmMedium: { type: String, trim: true, maxlength: 100 },
      utmCampaign: { type: String, trim: true, maxlength: 150 },
      device: { type: String, enum: ["mobile", "tablet", "desktop", ""], default: "" },
    },

    // Login tracking: latest login + the last 20 logins with the page they logged in from.
    lastLoginAt: { type: Date, default: null },
    lastLoginPage: { type: String, trim: true, maxlength: 300, default: "" },
    loginCount: { type: Number, default: 0 },
    loginHistory: {
      type: [
        {
          _id: false,
          at: { type: Date, default: Date.now },
          page: { type: String, trim: true, maxlength: 300 },
          method: { type: String, enum: ["email", "phone"] },
          device: { type: String, default: "" },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

const Student = mongoose.model("Student", studentSchema);
export default Student;
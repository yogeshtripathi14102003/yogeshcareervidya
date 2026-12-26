// One "Suggest me a university" questionnaire, as submitted (after OTP verification).
// Linked to the catalog (course, specialization, recommended universities) and to the CRM lead.
import mongoose from "mongoose";

const Choice = new mongoose.Schema({ key: { type: String, trim: true }, label: { type: String, trim: true } }, { _id: false });

const UniversitySuggestionSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true }, // public reference, e.g. SMU-261223-7K3Q9P
    requestId: { type: String, trim: true, maxlength: 64 }, // client's id for this submission: retries never create a second one

    degree: { key: { type: String, trim: true }, label: { type: String, trim: true } },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    courseName: { type: String, trim: true },
    courseSlug: { type: String, trim: true },
    specialization: { type: mongoose.Schema.Types.ObjectId, ref: "Specialization", default: null },
    specializationName: { type: String, trim: true, default: "" },
    helpMeDecide: { type: Boolean, default: false },

    working: { type: Boolean, required: true },
    budget: { key: String, label: String, min: Number, max: Number },
    currentSalary: { type: Choice, default: null },
    targetSalary: { type: Choice, default: null },
    score: { type: Choice, default: null }, // graduation % (12th % for UG)
    experience: { type: Choice, default: null },

    contact: {
      name: { type: String, trim: true, required: true },
      mobile: { type: String, trim: true, required: true, index: true },
      email: { type: String, trim: true, lowercase: true },
      state: { type: String, trim: true },
      city: { type: String, trim: true },
    },
    phoneVerified: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    otpChannel: { type: String, enum: ["sms", "email", null], default: null }, // where the OTP was verified
    verifiedAt: { type: Date },

    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null, index: true },
    leadIsNew: { type: Boolean, default: false }, // false: added to the student's open lead

    recommendations: [
      {
        _id: false,
        university: { type: mongoose.Schema.Types.ObjectId, ref: "University" },
        name: String,
        slug: String,
        fee: { type: Number, default: null },
        withinBudget: { type: Boolean, default: true },
        eligibility: { type: String, default: "" }, // "" = fine; otherwise a note for the counsellor
      },
    ],

    sourceDetails: {
      page: String, pageTitle: String, landingPage: String, referrer: String,
      utmSource: String, utmMedium: String, utmCampaign: String, device: String,
    },
  },
  { timestamps: true }
);

UniversitySuggestionSchema.index({ createdAt: -1 });
UniversitySuggestionSchema.index({ requestId: 1 }, { unique: true, partialFilterExpression: { requestId: { $type: "string" } } });

export default mongoose.models.UniversitySuggestion || mongoose.model("UniversitySuggestion", UniversitySuggestionSchema);

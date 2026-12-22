import mongoose from "mongoose";
import { SeoSchema, pageFields } from "./sections.js";

// One specialization of one course (Online MBA → Marketing). Has its own page at
// /course/<course-slug>/<slug>. Which universities teach it comes from Offering.specializations.
const SpecializationSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    domain: { type: mongoose.Schema.Types.ObjectId, ref: "Domain", default: null, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    shortDescription: { type: String, trim: true, default: "" },
    description: { type: String, default: "" }, // rich text
    image: { type: String, default: "" },
    duration: { type: String, trim: true, default: "" },
    eligibility: { type: String, trim: true, default: "" },
    careerRoles: [{ _id: false, role: { type: String, trim: true }, salary: { type: String, trim: true } }],
    skills: { type: [String], default: [] },
    faqs: [{ _id: false, question: { type: String, trim: true }, answer: { type: String, trim: true } }],
    order: { type: Number, default: 0 },
    status: { type: String, enum: ["draft", "published"], default: "published", index: true },
    seo: { type: SeoSchema, default: () => ({}) },
    ...pageFields,
  },
  { timestamps: true, minimize: false }
);

SpecializationSchema.index({ course: 1, slug: 1 }, { unique: true });

export default mongoose.models.Specialization || mongoose.model("Specialization", SpecializationSchema);

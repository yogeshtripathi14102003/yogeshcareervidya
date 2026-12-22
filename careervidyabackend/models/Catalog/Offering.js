import mongoose from "mongoose";

// THE link between a university and a course — one record per pair, the single source
// of truth for "which university teaches what, at what fee". Course.universities and
// University.courses are snapshots rebuilt from these (catalog.sync.js).
const OfferingSchema = new mongoose.Schema(
  {
    university: { type: mongoose.Schema.Types.ObjectId, ref: "University", required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    specializations: [{ type: mongoose.Schema.Types.ObjectId, ref: "Specialization" }],
    fees: {
      total: { type: String, default: "" }, // as shown: "₹1,50,000"
      perSemester: { type: String, default: "" },
      registration: { type: String, default: "" },
      emiFrom: { type: String, default: "" },
      amount: { type: Number, default: null, index: true }, // lowest total parsed from the text, for filter + sort
      amountMax: { type: Number, default: null }, // highest, when the text is a range
    },
    duration: { type: String, default: "" },
    mode: { type: String, default: "Online" },
    eligibility: { type: String, default: "" },
    details: { type: String, default: "" },
    applyLink: { type: String, default: "" },
    brochureLink: { type: String, default: "" },
    displayOrder: { type: Number, default: 0 },
    isTopRated: { type: Boolean, default: false },
    badgeText: { type: String, default: "" },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

OfferingSchema.index({ university: 1, course: 1 }, { unique: true });
OfferingSchema.index({ specializations: 1 });

export default mongoose.models.Offering || mongoose.model("Offering", OfferingSchema);

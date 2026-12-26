import mongoose from "mongoose";

// A career test (Career Finder). The admin writes everything: the questions, the
// answer options and, for every option, how many points it gives each "result path"
// (e.g. after 12th: Science PCM / PCB / Commerce / Arts / Design). The path with
// the highest share of points is the student's best match.

const resultSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true }, // stable id used by option scores
    name: { type: String, required: true, trim: true }, // "Science (PCM): Engineering & Tech"
    summary: { type: String, default: "" }, // why this path suits them
    careers: { type: [String], default: [] }, // "Software Engineer", "Data Scientist"…
    courses: { type: [String], default: [] }, // "B.Tech", "BCA"… (names, shown as chips)
    courseSlugs: { type: [String], default: [] }, // optional links to /course/<slug>
    color: { type: String, default: "#0b3d91" },
  },
  { _id: false }
);

const optionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    // { resultKey: points }
    scores: { type: Map, of: Number, default: {} },
  },
  { _id: true }
);

const questionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    hint: { type: String, default: "" },
    section: { type: String, default: "" }, // "Interests", "Personality", "EQ"…
    multiple: { type: Boolean, default: false }, // pick more than one option
    options: { type: [optionSchema], default: [] },
  },
  { _id: true }
);

const assessmentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
    audience: { type: String, default: "" }, // "11th & 12th students"
    theme: { type: String, enum: ["blue", "orange", "white"], default: "blue" },
    durationMin: { type: Number, default: 15 },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    loginRequired: { type: Boolean, default: true },
    resultIntro: { type: String, default: "" },
    results: { type: [resultSchema], default: [] },
    questions: { type: [questionSchema], default: [] },
    attemptCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

assessmentSchema.index({ isActive: 1, order: 1 });

export default mongoose.models.Assessment || mongoose.model("Assessment", assessmentSchema);

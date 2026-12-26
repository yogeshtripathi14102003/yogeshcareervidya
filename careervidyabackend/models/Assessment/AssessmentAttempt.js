import mongoose from "mongoose";

// One finished Career Finder test: what the student answered and the result they got.
// The result is stored as it was at that moment, so later edits to the test do not
// change an old report.
const attemptSchema = new mongoose.Schema(
  {
    assessment: { type: mongoose.Schema.Types.ObjectId, ref: "Assessment", required: true, index: true },
    assessmentTitle: { type: String, default: "" },
    assessmentSlug: { type: String, default: "" },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "Student", index: true },
    userName: { type: String, default: "" },
    userEmail: { type: String, default: "" },
    userMobile: { type: String, default: "" },
    answers: [
      {
        question: mongoose.Schema.Types.ObjectId,
        questionText: String,
        options: [mongoose.Schema.Types.ObjectId],
        optionTexts: [String],
        _id: false,
      },
    ],
    // ranked best match first
    scores: [
      {
        key: String,
        name: String,
        points: Number,
        max: Number,
        percent: Number,
        _id: false,
      },
    ],
    top: {
      key: String,
      name: String,
      summary: String,
      careers: [String],
      courses: [String],
      courseSlugs: [String],
      color: String,
    },
    resultIntro: { type: String, default: "" },
  },
  { timestamps: true }
);

attemptSchema.index({ user: 1, createdAt: -1 });

export default mongoose.models.AssessmentAttempt || mongoose.model("AssessmentAttempt", attemptSchema);

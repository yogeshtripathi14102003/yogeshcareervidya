import mongoose from "mongoose";

const documentSchema = new mongoose.Schema({
  fileName:    { type: String },
  fileType:    { type: String },
  filePath:    { type: String },
  fileUrl:     { type: String },

  // ✅ Verification fields
  status: {
    type: String,
    enum: ["pending", "done", "rejected"],
    default: "pending",
  },
  adminRemark: { type: String, default: "" }, // rejection reason
  verifiedAt:  { type: Date },
  uploadedAt:  { type: Date, default: Date.now },
});

const leadAdmissionSchema = new mongoose.Schema(
  {
    studentName:       { type: String, required: true },
    fatherName:        { type: String },
    motherName:        { type: String },
    adhraNumber:       { type: String, unique: true },
    dob:               { type: Date },
    email:             { type: String, required: true, unique: true },
    phone:             { type: String, unique: true },
    city:              { type: String },
    universityName:    { type: String },
    course:            { type: String },
    branch:            { type: String },
    admissionDate:     { type: Date, default: Date.now },
    semesterFees:      { type: Number },
    semesterCount:     { type: Number },
    registrationFee:   { type: Number },
    admissionFees:     { type: Number },
    examFees:          { type: Number },
    totalFees:         { type: Number },
    c_semesterFees:    { type: Number },
    c_semesterCount:   { type: Number },
    c_registrationFee: { type: Number },
    c_examFees:        { type: Number },
    c_discount:        { type: Number },
    c_totalFees:       { type: Number },
    discount:          { type: String },
    refrelname:        { type: String },
    counselorName:     { type: String, required: true },
    counselor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Counselor",
      required: false,
    },

    documents: [documentSchema], // ✅ Array with verification
  },
  { timestamps: true }
);

export default mongoose.model("LeadAdmission", leadAdmissionSchema);
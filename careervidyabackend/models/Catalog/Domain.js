import mongoose from "mongoose";
import { SeoSchema } from "./sections.js";

// A study area ("Management", "Computer Applications"…). Courses belong to one domain;
// search, filters and menus group by it.
const DomainSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    shortName: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    icon: { type: String, default: "" }, // image URL or lucide icon name
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    keywords: { type: [String], default: [] }, // extra search words ("business", "it")
    seo: { type: SeoSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export default mongoose.models.Domain || mongoose.model("Domain", DomainSchema);

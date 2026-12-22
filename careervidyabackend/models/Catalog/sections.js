import mongoose from "mongoose";

// Page builder — admins add, order and hide blocks of these types on any course,
// university or specialization page; the website renders them with no code change.
export const SECTION_TYPES = ["richText", "list", "cards", "table", "faq", "steps", "stats", "imageText", "video", "cta"];

export const SectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true }, // stable key, used in `layout` and as the page anchor
    type: { type: String, enum: SECTION_TYPES, required: true },
    title: { type: String, trim: true, default: "" },
    subtitle: { type: String, trim: true, default: "" },
    navLabel: { type: String, trim: true, default: "" }, // short label for the sticky page menu
    visible: { type: Boolean, default: true },
    data: { type: mongoose.Schema.Types.Mixed, default: {} }, // shape depends on `type` (validated in catalog.validation.js)
  },
  { _id: false, minimize: false }
);

// Order of everything on the page: built-in blocks ("overview", "fees"…) and custom
// section ids. A page without a layout uses the default order.
export const LayoutItemSchema = new mongoose.Schema(
  { key: { type: String, required: true }, visible: { type: Boolean, default: true } },
  { _id: false }
);

export const SeoSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    keywords: { type: [String], default: [] },
  },
  { _id: false }
);

// The fields every catalog page shares (added to Course, University, Specialization).
export const pageFields = {
  sections: { type: [SectionSchema], default: [] },
  layout: { type: [LayoutItemSchema], default: [] },
  aliases: { type: [String], default: [] }, // other names people search for ("MBA", "Master of Business Administration")
};

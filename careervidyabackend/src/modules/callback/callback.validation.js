import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const STATUSES = ["Pending", "Contacted", "Completed", "Cancelled"];
const INQUIRY = ["Request Call Back", "Book Counselling"];

const optionalDate = z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.date().nullable());

export const idParam = z.object({ id: objectId });

export const createCallbackSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required").max(100),
    email: z.string().trim().toLowerCase().email("Valid email is required").max(150),
    mobileNumber: z.string().trim().regex(/^\+?[\d\s-]{8,16}$/, "Valid mobile number is required"),
    gender: z.enum(["Male", "Female", "Other"]).optional(),
    course: z.string().trim().max(150).optional(),
    state: z.string().trim().max(100).optional(),
    fullAddress: z.string().trim().max(500).optional(),
    inquiryType: z.enum(INQUIRY).default("Request Call Back"),
    preferredDate: optionalDate.optional(),
    preferredTime: z.string().trim().max(50).optional().nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.inquiryType === "Book Counselling") {
      for (const f of ["gender", "course", "state", "fullAddress"]) {
        if (!v[f]) ctx.addIssue({ code: "custom", path: [f], message: "Please fill all fields for booking counselling." });
      }
    }
  });

// Admin edits: whitelist only — never $set the raw body.
export const updateCallbackSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email().max(150),
    mobileNumber: z.string().trim().regex(/^\+?[\d\s-]{8,16}$/),
    gender: z.enum(["Male", "Female", "Other"]),
    course: z.string().trim().max(150),
    state: z.string().trim().max(100),
    fullAddress: z.string().trim().max(500),
    inquiryType: z.enum(INQUIRY),
    preferredDate: optionalDate,
    preferredTime: z.string().trim().max(50).nullable(),
    status: z.enum(STATUSES),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const statusSchema = z.object({ status: z.enum(STATUSES) });

export const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
});

// Public "quick lead" (name + mobile only) from landing pages.
export const quickCallbackSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(100),
    mobile: z.string().trim().regex(/^[6-9]\d{9}$/, "Valid 10-digit mobile number is required"),
    goal: z.string().trim().max(150).optional(),
    source: z.string().trim().max(50).optional(),
  })
  .strict();

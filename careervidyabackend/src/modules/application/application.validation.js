import { z, optional, text, requiredText, formBoolean } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

export const STATUSES = ["Pending", "Reviewed", "Interview Scheduled", "Rejected", "Hired"];

// The model stores expectedSalary (LPA) and experience (years) as 1–2 character strings.
const shortNumber = (label) =>
  z.coerce.string().trim().regex(/^\d{1,2}$/, `${label} must be a number between 0 and 99`);

const fields = {
  name: requiredText("Name", 100),
  email: z.string({ error: "Email is required" }).trim().toLowerCase().email("Enter a valid email").max(200),
  phone: optional(z.string().trim().refine((v) => /^\+?[\d\s-]{10,16}$/.test(v), "Enter a valid phone number")),
  expectedSalary: shortNumber("Expected salary"),
  experience: shortNumber("Experience"),
  noticePeriod: z.coerce.number({ error: "Notice period is required" }).int().min(0, "Notice period cannot be negative").max(30, "Notice period cannot exceed 30 days"),
};

export const createSchema = z.object(fields);
export const updateSchema = z.object(fields).partial();
export const statusSchema = z.object({
  status: z.enum(STATUSES, { error: "Invalid status value" }),
  description: optional(text(5000)), // message e-mailed to the applicant
  notify: optional(formBoolean), // e-mail the applicant (the "Send Email" dialog); the status dropdown does not
});

// GET /:id/file/:field — which stored file to show.
export const fileParams = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid id"),
  field: z.enum(["resume", "additionalDocument"]),
});

import { z, optional, text, requiredText } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

// Website "Get in touch" / query forms (QueryPopup, Chatbot, Subheader, Blog sidebar...).
// Unknown keys some forms add (studentName, description...) are stripped.
export const createSchema = z.object({
  name: requiredText("Name", 100),
  email: z.string({ error: "Email is required" }).trim().toLowerCase().email("Enter a valid email").max(200),
  mobile: z
    .string({ error: "Mobile is required" })
    .trim()
    .refine((v) => /^\+?[\d\s-]{10,16}$/.test(v), "Enter a valid mobile number"),
  course: requiredText("Course"),
  branch: requiredText("Branch"),
  city: optional(text(100)),
  message: optional(text(2000)),
  // Where the form was sent from (page, campaign). Cleaned again in the service.
  source: z.record(z.string(), z.string().max(500)).optional(),
});

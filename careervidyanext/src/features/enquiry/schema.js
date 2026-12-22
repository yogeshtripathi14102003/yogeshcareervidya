// The one enquiry ("Get in touch" / "Request a call") form. Matches the
// backend's contact validation (careervidyabackend/src/modules/contact).
import { rules, z } from "@/components/forms/schemas.js";

export const enquirySchema = z.object({
  name: rules.name,
  email: rules.email,
  mobile: rules.phone,
  course: z.string().trim().min(1, "Please select a course"),
  branch: z.string().trim().min(1, "Please select a specialization"),
  city: z.string().trim().max(100).optional().or(z.literal("")),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const ENQUIRY_DEFAULTS = { name: "", email: "", mobile: "", course: "", branch: "", city: "", message: "" };

import { z, optional, text, requiredText } from "../../common/utils/zod.js";

export const DEPARTMENTS = [
  "Counselor", "Human Resource", "Assistant Manager", "Software Development", "Sales & Growth",
  "Frontend Development", "Backend Development", "DevOps", "Management", "Finance & Accounts",
  "Digital Marketing", "Software Testing", "IT Support",
];

export const jobIdParam = z.object({ jobId: z.string().trim().regex(/^[\w-]{1,50}$/, "Invalid job id") });

const requirements = z.array(z.string().trim().max(500)).max(50).transform((a) => a.filter(Boolean));

const fields = {
  title: requiredText("Title"),
  description: requiredText("Description", 20000),
  salaryRange: z.coerce.number({ error: "Salary must be a number" }).min(0),
  requirements: requirements.default([]),
  hrEmail: z.string({ error: "HR email is required" }).trim().toLowerCase().email("Invalid email"),
  position: requiredText("Position"),
  location: requiredText("Location"),
  department: z.enum(DEPARTMENTS, { error: "Not a valid department" }),
  experience: requiredText("Experience", 50),
};

export const createSchema = z.object(fields);
export const updateSchema = z
  .object({ ...fields, requirements, description: optional(text(20000)) }) // no defaults: absent keys stay untouched
  .partial();
export const listQuery = z.object({
  page: optional(z.coerce.number().int().min(1)),
  limit: optional(z.coerce.number().int().min(1).max(100)),
});

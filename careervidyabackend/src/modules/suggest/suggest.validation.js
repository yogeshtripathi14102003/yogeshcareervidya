import { z } from "zod";
import { KEYS } from "./suggest.options.js";

const slug = z.string().trim().regex(/^[a-z0-9-]{1,120}$/, "Invalid value");
const choice = (keys, msg) => z.string().trim().refine((v) => keys.includes(v), msg);
const text = (max) => z.string().trim().max(max);

export const idParam = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid id") });
export const codeParam = z.object({ code: z.string().trim().regex(/^SMU-\d{6}-[A-Z0-9]{6}$/, "Invalid code") });

export const submitSchema = z
  .object({
    requestId: z.string().trim().regex(/^[A-Za-z0-9-]{8,64}$/).optional(),
    course: slug,
    specialization: slug.optional().or(z.literal("")).transform((v) => v || undefined),
    working: z.enum(["yes", "no"], { error: "Please tell us if you are working" }),
    budget: choice(KEYS.budget, "Please choose your budget"),
    currentSalary: z.string().trim().optional(),
    targetSalary: choice(KEYS.targetSalary, "Please choose your target salary"),
    score: choice(KEYS.score, "Please choose your percentage"),
    experience: z.string().trim().optional(),
    name: z.string().trim().min(2, "Please enter your full name").max(100),
    mobile: z.string().trim().regex(/^(\+?91)?[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
    email: z.string().trim().toLowerCase().email("Please enter a valid email"),
    state: text(80).min(1, "Please choose your state"),
    city: text(80).min(1, "Please choose your city"),
    verificationToken: z.string().trim().min(20, "Please verify your mobile number").max(2000),
    source: z.record(z.string(), z.unknown()).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.working === "yes") {
      if (!KEYS.currentSalary.includes(v.currentSalary || "")) ctx.addIssue({ code: "custom", path: ["currentSalary"], message: "Please choose your current salary" });
      if (!KEYS.experience.includes(v.experience || "") || v.experience === "none") ctx.addIssue({ code: "custom", path: ["experience"], message: "Please choose your work experience" });
    }
  });

export const listQuery = z.object({
  q: text(100).optional(),
  course: slug.optional(),
  verified: z.enum(["yes", "no"]).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

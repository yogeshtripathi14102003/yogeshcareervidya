// Validation for the one student sign-up / login form used across the site.
// Field names match what the backend's verify-otp (purpose "register") stores.
import { rules, z } from "@/components/forms/schemas.js";

export const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

const req = (label) => z.string().trim().min(1, `Please select ${label}`);
// Optional choices: the student may leave them empty.
const optional = () => z.string().trim().max(200).optional().default("");

export const registerSchema = z.object({
  name: rules.name,
  email: rules.email,
  mobileNumber: rules.phone,
  dob: z.string().min(1, "Please enter your date of birth"),
  gender: req("your gender"),
  subsidyCoupon: optional(),
  course: optional(),
  branch: optional(),
  state: optional(),
  city: optional(),
  addresses: z.string().trim().min(5, "Please enter your full address").max(300),
  university: z.string().trim().max(40).optional().default(""),
  couponCode: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === "" || /^[A-Z0-9-]{4,30}$/.test(v), "Please enter a valid coupon code")
    .optional()
    .default(""),
});

export const REGISTER_DEFAULTS = {
  name: "", email: "", mobileNumber: "", dob: "", gender: "", subsidyCoupon: "",
  course: "", branch: "", state: "", city: "", addresses: "", university: "", couponCode: "",
};

const PHONE = /^[6-9]\d{9}$/;
// Mobile and email are separate fields on purpose: sharing one field name let the
// mobile field's "digits only" cleaner run on typed emails, which then showed "Required".
export const loginSchema = z
  .object({ via: z.enum(["phone", "email"]), phone: z.string().optional().default(""), email: z.string().optional().default("") })
  .superRefine((v, ctx) => {
    if (v.via === "phone") {
      const digits = v.phone.replace(/\D/g, "").slice(-10);
      if (!digits) ctx.addIssue({ code: "custom", path: ["phone"], message: "Please enter your mobile number" });
      else if (!PHONE.test(digits)) ctx.addIssue({ code: "custom", path: ["phone"], message: "Enter a valid 10-digit mobile number" });
    } else {
      const email = v.email.trim();
      if (!email) ctx.addIssue({ code: "custom", path: ["email"], message: "Please enter your email" });
      else if (!z.string().email().safeParse(email).success) ctx.addIssue({ code: "custom", path: ["email"], message: "Please enter a valid email" });
    }
  });

export const otpSchema = z.object({ otp: rules.otp });

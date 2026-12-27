// Reusable zod rules so every form validates the same way.
// Only the pieces we use are imported: `import { z } from "zod"` pulls the whole
// library (every language and JSON-schema code, ~300 KB) into every page.
import { string, object, literal, enum as zEnum, config } from "zod";
import en from "zod/v4/locales/en.js";

config(en()); // English default messages (what `import { z }` used to set up)

const z = { string, object, literal, enum: zEnum };

export const rules = {
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  email: z.string().trim().toLowerCase().email("Please enter a valid email"),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
  required: (label = "This field") => z.string().trim().min(1, `${label} is required`),
  optionalText: z.string().trim().max(500).optional().or(z.literal("")),
};

export { z };

import { z } from "../../common/utils/zod.js";

export const compareQuery = z.object({
  ids: z
    .string({ error: "University IDs are required" })
    .transform((s) => [...new Set(s.split(",").map((x) => x.trim()).filter(Boolean))])
    .pipe(
      z
        .array(z.string().regex(/^[a-f\d]{24}$/i, "Invalid university id"))
        .min(2, "Select at least 2 universities to compare")
        .max(4, "You can compare up to 4 universities")
    ),
});

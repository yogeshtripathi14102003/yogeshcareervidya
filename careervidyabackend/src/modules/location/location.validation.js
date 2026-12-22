import { z } from "../../common/utils/zod.js";

export const stateParam = z.object({ state: z.string().trim().min(1).max(100) });

export const bulkSchema = z
  .array(
    z.object({
      state: z.string().trim().min(1, "State is required").max(100),
      districts: z.array(z.string().trim().min(1).max(100)).max(500),
    }),
    { error: "Array of states required" }
  )
  .min(1, "Array of states required")
  .max(100);

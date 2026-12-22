import { z } from "../../common/utils/zod.js";

export const updateSchema = z.object({
  inactivityLimitMinutes: z.coerce
    .number({ error: "inactivityLimitMinutes must be a number between 1 and 1440." })
    .int()
    .min(1, "inactivityLimitMinutes must be a number between 1 and 1440.")
    .max(1440, "inactivityLimitMinutes must be a number between 1 and 1440."),
});

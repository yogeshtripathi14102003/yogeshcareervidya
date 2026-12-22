import { z, optional } from "../../common/utils/zod.js";

const PERIODS = ["daily", "weekly", "monthly", "yearly"];
const MAX_RANGE_DAYS = 3 * 366;

export const reportQuery = z
  .object({
    period: optional(z.enum(PERIODS)),
    from: optional(z.coerce.date({ error: "from must be a date" })),
    to: optional(z.coerce.date({ error: "to must be a date" })),
    format: optional(z.enum(["xlsx", "csv"])),
  })
  .refine((q) => (q.from && q.to) || q.period, "period must be one of daily/weekly/monthly/yearly, or provide from & to")
  .refine((q) => !(q.from && q.to) || q.from <= q.to, "from must be before to")
  .refine((q) => !(q.from && q.to) || (q.to - q.from) / 86400000 <= MAX_RANGE_DAYS, "Date range can be at most 3 years");

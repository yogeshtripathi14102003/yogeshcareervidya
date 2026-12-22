import { z, optional, text } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

export const trackSchema = z.object({
  page: optional(text(300)).transform((p) => p || "/"),
  browser: optional(text(100)),
  device: optional(text(50)),
  os: optional(text(100)),
  referrer: optional(text(500)),
});

export const listQuery = z.object({ limit: optional(z.coerce.number().int().min(1).max(5000)) });

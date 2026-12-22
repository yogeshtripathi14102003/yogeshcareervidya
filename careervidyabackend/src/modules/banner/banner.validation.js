import { z, objectId, optional, requiredText, formBoolean, formDate } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

export const POSITIONS = ["HERO", "STRIP"];
const position = z.preprocess((v) => (typeof v === "string" ? v.trim().toUpperCase() : v), z.enum(POSITIONS, { error: "Position must be HERO or STRIP" }));
const link = z.string().trim().max(1000).refine((u) => u.startsWith("/") || /^https?:\/\//i.test(u), "Link must start with / or http(s)://");

const fields = {
  title: requiredText("Title"),
  position,
  linkUrl: optional(link),
  promotionId: optional(objectId),
  startDate: optional(formDate),
  endDate: optional(formDate),
  isActive: optional(formBoolean),
};

export const createSchema = z.object(fields);
export const updateSchema = z.object(fields).partial();
export const activeQuery = z.object({ position: optional(position) });

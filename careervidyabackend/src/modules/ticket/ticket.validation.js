import { z, objectId, optional, text, requiredText } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

const URGENCY = ["Low", "Medium", "High", "Urgent"];
const STATUS = ["Open", "In-Progress", "Resolved", "Closed"];

const description = z.object({
  issue: optional(text(5000)),
  goals: optional(text(5000)),
  urgency: optional(z.enum(URGENCY)),
});

// status/messages/resolution can never be set from create; counselorId is forced for counselors.
export const createSchema = z.object({
  subject: requiredText("Subject"),
  description: description.optional(),
  counselorId: optional(objectId),
  userId: optional(objectId),
});

export const updateSchema = z
  .object({
    subject: requiredText("Subject"),
    description: description,
    status: z.enum(STATUS),
    counselorId: objectId, // admin only (stripped for counselors in the service)
    userId: objectId,
  })
  .partial();

export const listQuery = z.object({ counselorId: optional(objectId) });
export const ticketIdParam = z.object({ ticketId: objectId });
export const messageSchema = z.object({ message: requiredText("Message", 2000) });
export const resolveSchema = z.object({ summary: optional(text(2000)), finalNotes: optional(text(5000)) });

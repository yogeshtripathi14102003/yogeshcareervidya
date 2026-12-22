import { z, objectId, optional, text, requiredText } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

const date = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");
const time = requiredText("Time", 20);
const seats = z.coerce.number().int("Seats must be a whole number").min(1, "At least 1 seat").max(500);

export const createSchema = z.object({ date, time, totalSeats: optional(seats) });
export const updateSchema = createSchema.partial();

export const bookSchema = z.object({
  studentName: requiredText("Name", 100),
  studentEmail: z.string({ error: "Email is required" }).trim().toLowerCase().email("Enter a valid email").max(200),
  studentMobile: z.string({ error: "Mobile is required" }).trim().refine((v) => /^\+?[\d\s-]{10,16}$/.test(v), "Enter a valid mobile number"),
  course: requiredText("Course"),
  branch: requiredText("Branch"),
  description: optional(text(2000)),
  city: optional(text(100)),
});

export const approveSchema = z.object({ bookingId: optional(objectId) });
export const rejectSchema = z.object({ bookingId: optional(objectId), rejectionReason: optional(text(500)) });

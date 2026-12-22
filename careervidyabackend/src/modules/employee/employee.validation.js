import { z, optional, text, requiredText, formBoolean } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

const date = (label) => z.coerce.date({ error: `Valid ${label} is required` });

const fields = {
  empId: requiredText("empId", 50),
  name: requiredText("Name", 100),
  email: z.string({ error: "Valid email is required" }).trim().toLowerCase().email("Valid email is required"),
  phone: optional(text(30)),
  department: requiredText("Department", 100),
  designation: requiredText("Designation", 100),
  dob: date("DOB"),
  joiningDate: date("joining date"),
  alertDobDays: optional(z.coerce.number().int().min(0).max(365)),
  alertAnnivDays: optional(z.coerce.number().int().min(0).max(365)),
  active: optional(formBoolean),
};

export const createSchema = z.object(fields);
// empId is the business key and never changes after creation.
const { empId, ...editable } = fields;
export const updateSchema = z.object(editable).partial();

export const listQuery = z.object({
  q: optional(text(100)),
  department: optional(text(100)),
  active: optional(formBoolean),
  page: optional(z.coerce.number().int().min(1)),
  limit: optional(z.coerce.number().int().min(1).max(200)),
});

export const alertsQuery = z.object({
  days: optional(z.coerce.number().int().min(0).max(366)),
  type: optional(z.enum(["birthday", "anniversary"])),
});

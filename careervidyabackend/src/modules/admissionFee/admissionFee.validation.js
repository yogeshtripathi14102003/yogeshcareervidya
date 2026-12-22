import { z, requiredText } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

// Model stores these as Mixed (number or text like "On request").
const amount = z.union([z.number().min(0), z.string().trim().max(100)]).optional();

const semesterFees = z
  .array(
    z.object({
      semester: z.coerce.number().int().min(1, "Invalid semester fee data").max(20),
      fee: z.coerce.number().min(0, "Invalid semester fee data"),
    }),
    { error: "Semester fees are required" }
  )
  .min(1, "Semester fees are required")
  .max(20);

const fields = {
  universityName: requiredText("University", 200),
  course: requiredText("Course", 200),
  branch: requiredText("Branch", 200),
  totalFees: amount,
  examFee: amount,
  registrationFee: amount,
  semesterFees,
};

export const createSchema = z.object(fields);
export const updateSchema = z.object(fields).partial();

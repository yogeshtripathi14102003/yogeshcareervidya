import { z, optional, requiredText } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

export const createSchema = z.object({
  name: requiredText("Name", 100),
  company: requiredText("Company", 150),
});

export const updateSchema = z.object({
  name: optional(requiredText("Name", 100)),
  company: optional(requiredText("Company", 150)),
});

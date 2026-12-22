// Reusable zod building blocks for module validation files.
import { z } from "zod";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
export const idParam = z.object({ id: objectId });

// Forms (and multipart bodies) send "" for empty inputs: treat that as "not given".
export const blankToUndef = (v) => (v === "" || v === null ? undefined : v);
// The outer .optional() lets the key be missing; the inner one accepts "" -> undefined.
export const optional = (schema) => z.preprocess(blankToUndef, schema.optional()).optional();

// multipart/form-data sends everything as strings.
export const formBoolean = z.preprocess(
  (v) => (v === "true" || v === "1" ? true : v === "false" || v === "0" ? false : v),
  z.boolean()
);
export const formNumber = z.preprocess(blankToUndef, z.coerce.number());
export const formDate = z.preprocess(blankToUndef, z.coerce.date());

export const text = (max = 200) => z.string().trim().max(max);
export const requiredText = (label, max = 200) => z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(max);
export const pagination = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export { z };

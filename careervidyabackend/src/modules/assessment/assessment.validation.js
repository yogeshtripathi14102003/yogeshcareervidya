import { z } from "zod";
import { objectId } from "../../common/utils/zod.js";

export const idParam = z.object({ id: objectId });
export const slugParam = z.object({ slug: z.string().trim().regex(/^[a-z0-9-]{1,120}$/, "Invalid test") });

export const submitSchema = z.object({
  answers: z
    .array(z.object({ question: objectId, options: z.array(objectId).min(1).max(20) }))
    .min(1, "Please answer the questions")
    .max(300),
});

const str = (max) => z.string().trim().max(max);
const optStr = (max) => str(max).optional().default("");
const list = (max) => z.array(z.string().trim().max(200)).max(max).optional().default([]);
const optId = z.string().optional();

const optionSchema = z.object({
  _id: optId,
  text: str(500).min(1, "Every option needs text"),
  scores: z.record(z.string().max(120), z.coerce.number().min(-10).max(10)).optional().default({}),
});

const questionSchema = z.object({
  _id: optId,
  text: str(1000).min(1, "Every question needs text"),
  hint: optStr(500),
  section: optStr(80),
  multiple: z.boolean().optional().default(false),
  options: z.array(optionSchema).min(2, "Every question needs at least 2 options").max(12),
});

const resultSchema = z.object({
  key: optStr(120),
  name: str(160).min(1, "Every result path needs a name"),
  summary: optStr(2000),
  careers: list(40),
  courses: list(40),
  courseSlugs: list(40),
  color: z.string().trim().regex(/^#[0-9a-f]{3,8}$/i).optional().default("#0b3d91"),
});

export const saveSchema = z.object({
  title: str(200).min(2, "Please give the test a title"),
  slug: optStr(120),
  description: optStr(1500),
  audience: optStr(200),
  theme: z.enum(["blue", "orange", "white"]).optional().default("blue"),
  durationMin: z.coerce.number().min(1).max(240).optional().default(15),
  order: z.coerce.number().min(0).max(9999).optional().default(0),
  isActive: z.boolean().optional().default(true),
  loginRequired: z.boolean().optional().default(true),
  resultIntro: optStr(2000),
  results: z.array(resultSchema).max(20).optional().default([]),
  questions: z.array(questionSchema).max(200).optional().default([]),
});

export const attemptsQuery = z.object({
  assessment: objectId.optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

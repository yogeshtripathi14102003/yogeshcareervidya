import { z, objectId, optional, text, requiredText } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

const listPaging = {
  page: optional(z.coerce.number().int().min(1)),
  limit: optional(z.coerce.number().int().min(1).max(50)),
};

export const createQuestionSchema = z.object({
  title: requiredText("Title", 200),
  body: requiredText("Question body", 10000),
  category: optional(text(50)), // unknown categories fall back to "General" in the service
  tags: optional(z.array(z.string().trim().toLowerCase().max(30)).max(10)),
});

export const listQuestionsQuery = z.object({
  ...listPaging,
  search: optional(text(100)),
  category: optional(text(50)),
  tag: optional(text(30).toLowerCase()),
  status: optional(z.enum(["open", "closed"])),
});

export const pageQuery = z.object(listPaging);
export const questionIdParam = z.object({ questionId: objectId });

export const answerSchema = z.object({
  body: requiredText("Answer body", 10000),
  parentAnswer: optional(objectId),
});
export const updateAnswerSchema = answerSchema.pick({ body: true });

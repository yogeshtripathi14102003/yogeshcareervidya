import { ENDPOINTS } from "@/lib/api";
import { http } from "./http.js";

const Q = ENDPOINTS.qa;

/** Student Q&A. Every call needs a logged-in user. */
export const qaService = {
  list: (params) => http.get(Q.questions, params), // { data, total, page, totalPages, categories }
  mine: (params) => http.get(Q.myQuestions, params),
  thread: (id) => http.get(Q.question(id)), // { question, answers }
  ask: (body) => http.post(Q.questions, body),
  close: (id) => http.patch(`${Q.question(id)}/close`),
  reopen: (id) => http.patch(`${Q.question(id)}/reopen`),
  answer: (questionId, body, parentAnswer) => http.post(Q.answers(questionId), { body, ...(parentAnswer && { parentAnswer }) }),
  editAnswer: (id, body) => http.patch(Q.answer(id), { body }),
  toggleHelpful: (id) => http.patch(Q.helpful(id)),
};

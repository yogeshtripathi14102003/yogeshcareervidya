import Question, { QUESTION_CATEGORIES } from "../../../models/QA/Question.js";
import Answer from "../../../models/QA/Answer.js";
import { sanitizeRichText } from "../../../utilities/sanitizeRichText.js";
import { notifyCounselor, notifyStudent } from "../../../utilities/notifyCounselor.js";
import { emitToAdmins } from "../../../socket.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { logger } from "../../config/logger.js";

const STAFF = ["admin", "subadmin", "counselor"];
const STUDENT = ["user", "student"];
export const isStaff = (role) => STAFF.includes(role);
export const isStudent = (role) => STUDENT.includes(role);
const isAdmin = (role) => role === "admin" || role === "subadmin";

const safeNotify = (fn) => Promise.resolve().then(fn).catch((err) => logger.warn("QA notification failed", { err: err.message }));

// Counselors get a private notification; admins/subadmins a broadcast.
const notifyAnswerAuthor = (authorType, authorId, payload) =>
  authorType === "counselor"
    ? notifyCounselor(authorId, payload)
    : emitToAdmins("notification:new", { ...payload, createdAt: new Date() });

const paged = async (filter, { page = 1, limit = 15 }, build) => {
  const [data, total] = await Promise.all([build(Question.find(filter)).skip((page - 1) * limit).limit(limit).lean(), Question.countDocuments(filter)]);
  return { data, total, page, totalPages: Math.ceil(total / limit) };
};

export const qaService = {
  async createQuestion(user, { title, body, category, tags = [] }) {
    if (!isStudent(user.role)) throw ApiError.forbidden("Only students can ask questions.");
    return Question.create({
      student: user._id,
      title,
      body: sanitizeRichText(body),
      category: QUESTION_CATEGORIES.includes(category) ? category : "General",
      tags: tags.filter(Boolean).slice(0, 5),
    });
  },

  async listQuestions({ search, category, tag, status, ...p }) {
    const filter = {
      ...(search && { $text: { $search: search } }),
      ...(category && QUESTION_CATEGORIES.includes(category) && { category }),
      ...(tag && { tags: tag }),
      ...(status && { status }),
    };
    const result = await paged(filter, p, (q) => {
      q.populate("student", "name");
      return search ? q.select({ score: { $meta: "textScore" } }).sort({ score: { $meta: "textScore" } }) : q.sort({ createdAt: -1 });
    });
    return { ...result, categories: QUESTION_CATEGORIES };
  },

  listMine: (user, p) => paged({ student: user._id }, p, (q) => q.sort({ createdAt: -1 })),

  async getThread(id) {
    const question = await Question.findByIdAndUpdate(id, { $inc: { views: 1 } }, { new: true }).populate("student", "name").lean();
    if (!question) throw ApiError.notFound("Question not found");
    const answers = await Answer.find({ question: id }).sort({ createdAt: 1 }).lean();
    const replies = answers.filter((a) => a.parentAnswer);
    const threaded = answers
      .filter((a) => !a.parentAnswer)
      .map((a) => ({ ...a, replies: replies.filter((r) => String(r.parentAnswer) === String(a._id)) }));
    return { question, answers: threaded };
  },

  async setStatus(user, id, status) {
    if (!isStaff(user.role)) throw ApiError.forbidden("Access denied");
    const q = await Question.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean();
    if (!q) throw ApiError.notFound("Question not found");
    return q;
  },

  // Staff post top-level answers; the question's own student may reply to one of them.
  async createAnswer(user, questionId, { body, parentAnswer }) {
    const question = await Question.findById(questionId).lean();
    if (!question) throw ApiError.notFound("Question not found");
    if (question.status === "closed") throw ApiError.badRequest("This discussion is closed.");

    let parent = null;
    if (parentAnswer) {
      if (!isStudent(user.role) || String(question.student) !== String(user._id)) {
        throw ApiError.forbidden("Only the question's author can reply here.");
      }
      parent = await Answer.findById(parentAnswer).lean();
      if (!parent || String(parent.question) !== String(question._id)) throw ApiError.badRequest("Invalid answer to reply to.");
      if (parent.parentAnswer) throw ApiError.badRequest("You can only reply to a top-level answer.");
    } else if (!isStaff(user.role)) {
      throw ApiError.forbidden("Only staff can post a new answer.");
    }

    const answer = await Answer.create({
      question: question._id,
      authorId: user._id,
      authorType: parent ? "student" : user.role,
      authorName: user.name,
      body: sanitizeRichText(body),
      parentAnswer: parent ? parent._id : null,
    });

    if (parent) {
      if (isStaff(parent.authorType)) {
        safeNotify(() =>
          notifyAnswerAuthor(parent.authorType, parent.authorId, {
            type: "qa_new_reply",
            title: "New reply on your answer",
            message: `${user.name} replied to your answer on "${question.title}".`,
            question: question._id,
          })
        );
      }
    } else {
      await Question.updateOne({ _id: question._id }, { $inc: { answerCount: 1 } });
      safeNotify(() =>
        notifyStudent(question.student, {
          type: "qa_new_answer",
          title: "Your question got an answer",
          message: `${user.name} answered: "${question.title}".`,
          question: question._id,
        })
      );
    }
    return answer;
  },

  async updateAnswer(user, id, { body }) {
    const answer = await Answer.findById(id);
    if (!answer) throw ApiError.notFound("Answer not found");
    const own = isStaff(user.role) && String(answer.authorId) === String(user._id) && answer.authorType === user.role;
    if (!own && !isAdmin(user.role)) throw ApiError.forbidden("You can only edit your own answers.");
    answer.set({ body: sanitizeRichText(body), edited: true, editedAt: new Date() });
    await answer.save();
    return answer;
  },

  async toggleHelpful(user, id) {
    const answer = await Answer.findById(id).populate("question", "student");
    if (!answer) throw ApiError.notFound("Answer not found");
    if (answer.parentAnswer) throw ApiError.badRequest("Only top-level answers can be marked helpful.");
    if (!isStudent(user.role) || String(answer.question?.student) !== String(user._id)) {
      throw ApiError.forbidden("Only the question's author can mark this helpful.");
    }
    answer.isHelpful = !answer.isHelpful;
    await answer.save();
    return answer;
  },
};

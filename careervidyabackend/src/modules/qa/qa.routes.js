import { Router } from "express";
import { authenticate } from "../../common/middlewares/auth.middleware.js";
import { authenticatedApiLimiter } from "../../common/middlewares/rateLimit.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import * as ctrl from "./qa.controller.js";
import * as v from "./qa.validation.js";

const router = Router();
const byId = validate({ params: v.idParam });

// Every Q&A route requires login. Role rules (student asks / staff answers) live in the service.
router.use(authenticate, authenticatedApiLimiter);

router.post("/questions", validate({ body: v.createQuestionSchema }), ctrl.createQuestion);
router.get("/questions/mine", validate({ query: v.pageQuery }), ctrl.listMine);
router.get("/questions", validate({ query: v.listQuestionsQuery }), ctrl.listQuestions);
router.get("/questions/:id", byId, ctrl.getThread);
router.patch("/questions/:id/close", byId, ctrl.close);
router.patch("/questions/:id/reopen", byId, ctrl.reopen);

router.post("/questions/:questionId/answers", validate({ params: v.questionIdParam, body: v.answerSchema }), ctrl.createAnswer);
router.patch("/answers/:id", byId, validate({ body: v.updateAnswerSchema }), ctrl.updateAnswer);
router.patch("/answers/:id/helpful", byId, ctrl.toggleHelpful);

export default router;

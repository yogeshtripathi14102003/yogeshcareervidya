import { Router } from "express";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { cacheResponse } from "../../common/services/cache.service.js";
import * as ctrl from "./compare.controller.js";
import * as v from "./compare.validation.js";

const router = Router();

// GET /api/v1/?ids=a,b,c — exact root only (strict), so it can't shadow other /api/v1 routes.
router.get("/", validate({ query: v.compareQuery }), cacheResponse(300), ctrl.compare);

export default router;

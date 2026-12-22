import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import * as ctrl from "./video.controller.js";
import * as v from "./video.validation.js";

const router = Router();

router.get("/", ctrl.getVideos); // public — shown on the site
router.post("/add", ...guards.admin, validate({ body: v.createVideoSchema }), ctrl.addVideo);
router.delete("/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.deleteVideo);

export default router;

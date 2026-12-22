import { Router } from "express";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { otpLimiter } from "../../common/middlewares/rateLimit.middleware.js";
import * as ctrl from "./otp.controller.js";
import * as v from "./otp.validation.js";

const router = Router();

router.post("/send", otpLimiter, validate({ body: v.sendOtpSchema }), ctrl.sendOtp);
router.post("/verify", otpLimiter, validate({ body: v.verifyOtpSchema }), ctrl.verifyOtp);

export default router;

// Local testing only: print OTP codes in the backend terminal, because a laptop usually
// has no SMS (Twilio) set up and email may be blocked. Never runs on the live server.
import { env } from "../../config/env.js";

export const showDevOtp = (to, code) => {
  if (env.isProd || env.APP_ENV !== "local") return;
  console.log(`\n🔑 [LOCAL ONLY] OTP for ${to}: ${code}   (SMS/email may not arrive on a local machine)\n`);
};

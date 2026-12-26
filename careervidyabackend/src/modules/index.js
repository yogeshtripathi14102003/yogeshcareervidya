// Central module registry — every API route lives in src/modules/<name>.
//
// Each module's index.js exports { name, basePath, router }. Express matches in
// mount ORDER, so the order below matters:
//   1. self-contained modules with their own prefix (any order)
//   2. modules mounted on the shared "/api/v1" prefix, in the historical order
//   3. `lead` LAST — it runs router.use(auth) on everything under /api/v1, so any
//      router mounted after it would silently require a staff login.
//
// New module:  npm run make:module -- <name>   (scaffolds files + registers here)
import health from "./health/index.js";
import otp from "./otp/index.js";
import callback from "./callback/index.js";
import video from "./video/index.js";
import offer from "./offer/index.js";
import notification from "./notification/index.js";
import contact from "./contact/index.js";
import banner from "./banner/index.js";
import ourstudent from "./ourstudent/index.js";
import slot from "./slot/index.js";
import coupon from "./coupon/index.js";
import qa from "./qa/index.js";
import job from "./job/index.js";
import application from "./application/index.js";
import ticket from "./ticket/index.js";
import admissionFee from "./admissionFee/index.js";
import location from "./location/index.js";
import compare from "./compare/index.js";
import catalog from "./catalog/index.js";
import visitor from "./visitor/index.js";
import securityConfig from "./securityConfig/index.js";
import employee from "./employee/index.js";
import report from "./report/index.js";
import auth from "./auth/index.js";
import team from "./team/index.js";
import analytics from "./analytics/index.js";
import leadAdmission from "./leadAdmission/index.js";
import newsletter from "./newsletter/index.js";
import course from "./course/index.js";
import university from "./university/index.js";
import review from "./review/index.js";
import blog from "./blog/index.js";
import admission from "./admission/index.js";
import specialization from "./specialization/index.js";
import counselor from "./counselor/index.js";
import manageTeam from "./manageTeam/index.js";
import suggest from "./suggest/index.js";
import assessment from "./assessment/index.js";
import lead from "./lead/index.js";

export const MODULES = [
  health, otp, callback, video, offer, notification, contact, banner, ourstudent, slot, coupon, qa,
  job, application, ticket, admissionFee, location, compare, catalog, visitor, securityConfig, employee, report,
  // historical mount order (shared /api/v1 prefix)
  auth, team, analytics, leadAdmission, newsletter, course, university, review, blog,
  admission, specialization, counselor, manageTeam,
  suggest, assessment,
  lead, // MUST stay last
];

export const registerModules = (app) => {
  for (const m of MODULES) app.use(m.basePath, m.router);
};

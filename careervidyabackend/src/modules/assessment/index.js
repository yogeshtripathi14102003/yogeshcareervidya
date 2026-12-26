import router from "./assessment.routes.js";

export { assessmentService } from "./assessment.service.js";
// Career Finder tests (admin-built questions and scoring, results for logged-in users)
export default { name: "assessment", basePath: "/api/v1/assessments", router };

// Career Finder tests (backend: /api/v1/assessments).
import { ENDPOINTS } from "@/lib/api";
import { http } from "./http.js";

const A = ENDPOINTS.assessments;

export const assessmentService = {
  list: () => http.get(A.list).then((r) => r.data || []),
  take: (slug) => http.get(A.take(slug)).then((r) => r.data),
  submit: (slug, answers) => http.post(A.submit(slug), { answers }).then((r) => r.data),
  myReports: () => http.get(A.myReports).then((r) => r.data || []),
  report: (id) => http.get(A.report(id)).then((r) => r.data),
  // admin
  adminList: () => http.get(A.adminList).then((r) => r.data || []),
  adminGet: (id) => http.get(A.adminById(id)).then((r) => r.data),
  create: (body) => http.post(A.adminCreate, body).then((r) => r.data),
  update: (id, body) => http.put(A.adminById(id), body).then((r) => r.data),
  remove: (id) => http.delete(A.adminById(id)),
  attempts: (params) => http.get(A.adminAttempts, params),
  attempt: (id) => http.get(A.adminAttempt(id)).then((r) => r.data),
};

export default assessmentService;

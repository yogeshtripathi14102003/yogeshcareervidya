// Admissions created by counsellors (+ their documents). The backend scopes a
// counsellor to their own (and their team's, for team leads) admissions.
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { http } from "./http.js";

const A = ENDPOINTS.leadAdmission;
const list = (r) => (Array.isArray(r) ? r : r?.data || r?.admissions || r?.ad || []);

export const leadAdmissionService = {
  list: (params) => http.get(A.root, params).then(list),
  get: (id) => http.get(A.byId(id)).then((r) => r?.data ?? r),
  create: (body) => http.post(A.root, body),
  update: (id, body) => http.put(A.byId(id), body),
  remove: (id) => http.delete(A.byId(id)),
  documents: (id) => http.get(A.documents(id)).then((r) => r?.data ?? r?.documents ?? r),
  uploadDocuments: (id, formData, config) => http.upload(A.documents(id), formData, config),
  deleteDocument: (id, docId) => http.delete(A.document(id, docId)),
  notifications: () => http.get(A.notifications).then((r) => r?.data ?? r),
};

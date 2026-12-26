import { ENDPOINTS } from "@/lib/api";
import { http } from "./http.js";
import { api } from "@/lib/api";

const C = ENDPOINTS.careers;
const T = ENDPOINTS.tickets;
const A = ENDPOINTS.admissionFees;
const list = (r) => r?.data || [];

/** Job posts. list/get are public (careers page); the rest admin. `jobId` is the JOB-00001 style id. */
export const jobService = {
  list: (params) => http.get(C.jobs, params).then(list),
  get: (jobId) => http.get(C.jobById(jobId)).then((r) => r?.data),
  create: (body) => http.post(C.jobs, body),
  update: (jobId, body) => http.put(C.jobById(jobId), body),
  remove: (jobId) => http.delete(C.jobById(jobId)),
};

/** Job applications. apply() is public (multipart with `resume`); the rest admin. */
export const applicationService = {
  apply: (formData) => http.upload(C.resume, formData),
  list: () => http.get(C.resume).then(list),
  remove: (id) => http.delete(`${C.resume}/${id}`),
  /** The stored resume / document as a Blob (admin), for the in-page viewer. */
  file: (id, field) => api.get(`${C.resume}/${id}/file/${field}`, { responseType: "blob" }).then((r) => r.data),
  setStatus: (id, status) => http.patch(`${C.resume}/${id}/status`, { status }),
  /** Changes status AND e-mails the applicant. */
  notify: (id, status, description) => http.patch(`${C.resume}/${id}/status`, { status, description, notify: true }),
};

export const ticketService = {
  list: (params) => http.get(T.root, params).then(list),
  get: (id) => http.get(T.byId(id)).then((r) => r?.data),
  create: (body) => http.post(T.root, body),
  update: (id, body) => http.put(T.byId(id), body),
  remove: (id) => http.delete(T.byId(id)),
  message: (id, message) => http.patch(`${T.byId(id)}/notify`, { message }),
  resolve: (id, summary, finalNotes) => http.put(`${T.byId(id)}/resolve`, { summary, finalNotes }),
  broadcasts: () => http.get(T.notifyAll).then(list),
  broadcast: (message) => http.post(T.notifyAll, { message }),
  removeBroadcast: (id) => http.delete(`${T.notifyAll}/${id}`),
};

export const admissionFeeService = {
  list: () => http.get(A.all).then(list),
  create: (body) => http.post(A.add, body),
  bulkUpload: (rows) => http.post(A.bulkUpload, rows),
  update: (id, body) => http.put(A.update(id), body),
  remove: (id) => http.delete(A.remove(id)),
};

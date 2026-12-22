import { ENDPOINTS } from "@/lib/api";
import { http } from "./http.js";

const C = ENDPOINTS.content;

export const videoService = {
  list: () => http.get(C.videos).then((r) => r.data || r.videos || []),
  create: (body) => http.post(C.videoAdd, body),
  remove: (id) => http.delete(C.videoById(id)),
};

export const contentService = {
  activeBanners: () => http.get(C.bannerActive),
  team: () => http.get(C.team),
  ourStudents: () => http.get(C.ourStudents),
  offersByType: (type) => http.get(C.offerByType(type)),
  notifications: () => http.get(C.notifications),
  states: () => http.get(C.states),
  districts: (state) => http.get(C.districts(state)),
  getInTouch: (payload) => http.post(C.getInTouch, payload),
  subscribe: (email) => http.post(ENDPOINTS.newsletter.subscribe, { email }),
};

// ---- Admin CRUD (backend: src/modules/{banner,offer,notification,ourstudent,contact}) ----
// Lists are normalised to arrays whatever envelope the endpoint uses.
const asList = (r) => (Array.isArray(r) ? r : r?.data || []);

export const bannerService = {
  list: () => http.get(C.banner).then(asList),
  active: (position) => http.get(C.bannerActive, position ? { position } : undefined).then(asList),
  create: (formData) => http.upload(C.banner, formData),
  update: (id, formData) => http.put(C.bannerById(id), formData, { headers: { "Content-Type": "multipart/form-data" } }),
  remove: (id) => http.delete(C.bannerById(id)),
};

export const offerService = {
  list: () => http.get(C.offer).then(asList),
  byType: (type) => http.get(C.offerByType(type)).then(asList),
  create: (body) => http.post(C.offer, body),
  update: (id, body) => http.put(C.offerById(id), body),
  remove: (id) => http.delete(C.offerById(id)),
};

export const notificationService = {
  list: () => http.get(C.notifications).then(asList),
  create: (body) => http.post(C.notifications, body),
  update: (id, body) => http.put(C.notificationById(id), body),
  remove: (id) => http.delete(C.notificationById(id)),
};

export const ourStudentService = {
  list: () => http.get(C.ourStudents).then(asList),
  create: (formData) => http.upload(C.ourStudents, formData),
  update: (id, formData) => http.put(C.ourStudentById(id), formData, { headers: { "Content-Type": "multipart/form-data" } }),
  remove: (id) => http.delete(C.ourStudentById(id)),
};

/** Website "Get in touch" queries. submit() is public; list/remove are admin. */
export const enquiryService = {
  submit: (payload) => http.post(C.getInTouch, payload),
  list: () => http.get(C.getInTouch).then(asList),
  remove: (id) => http.delete(C.getInTouchById(id)),
};

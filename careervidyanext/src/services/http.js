// Tiny helpers so every service returns `data` (not the axios response) and
// throws errors that always carry a readable `userMessage`.
import { api } from "@/lib/api";

const unwrap = (p) => p.then((r) => r.data);

export const http = {
  get: (url, params, config) => unwrap(api.get(url, { params, ...config })),
  post: (url, body, config) => unwrap(api.post(url, body, config)),
  put: (url, body, config) => unwrap(api.put(url, body, config)),
  patch: (url, body, config) => unwrap(api.patch(url, body, config)),
  delete: (url, config) => unwrap(api.delete(url, config)),
  upload: (url, formData, config) => unwrap(api.post(url, formData, { headers: { "Content-Type": "multipart/form-data" }, ...config })),
};

/** Builds standard list/get/create/update/remove calls for a REST resource. */
export const crud = ({ list, byId, create = list, update = byId, remove = byId }) => ({
  list: (params) => http.get(list, params),
  get: (id) => http.get(byId(id)),
  create: (body) => http.post(create, body),
  update: (id, body) => http.put(typeof update === "function" ? update(id) : update, body),
  remove: (id) => http.delete(typeof remove === "function" ? remove(id) : remove),
});

export default http;

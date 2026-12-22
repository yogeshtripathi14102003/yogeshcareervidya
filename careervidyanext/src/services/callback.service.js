import { ENDPOINTS } from "@/lib/api";
import { http } from "./http.js";

export const callbackService = {
  request: (payload) => http.post(ENDPOINTS.callback.request, payload),
  list: (params) => http.get(ENDPOINTS.callback.all, params).then((r) => r.data || []),
  get: (id) => http.get(ENDPOINTS.callback.byId(id)).then((r) => r.data),
  update: (id, changes) => http.put(ENDPOINTS.callback.byId(id), changes),
  setStatus: (id, status) => http.patch(ENDPOINTS.callback.status(id), { status }),
  remove: (id) => http.delete(ENDPOINTS.callback.byId(id)),
};

export default callbackService;

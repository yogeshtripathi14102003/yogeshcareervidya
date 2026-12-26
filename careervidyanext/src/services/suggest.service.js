// "Suggest me a university" questionnaire (backend: /api/v1/suggest).
import { ENDPOINTS } from "@/lib/api";
import { http } from "./http.js";

const { suggest } = ENDPOINTS;

export const suggestService = {
  /** { degrees: [{ key, label, hint, courses: [...] }], questions, otpChannel } */
  options: () => http.get(suggest.options).then((r) => r.data),
  /** Answers + OTP verificationToken → { code, recommendations, ... } */
  submit: (body) => http.post(suggest.submit, body).then((r) => r.data),
  result: (code) => http.get(suggest.result(code)).then((r) => r.data),
  // Admin / CRM
  list: (params) => http.get(suggest.list, params),
  get: (id) => http.get(suggest.byId(id)).then((r) => r.data),
};

export default suggestService;

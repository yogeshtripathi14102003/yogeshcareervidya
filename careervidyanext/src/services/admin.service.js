import { ENDPOINTS } from "@/lib/api";
import { http } from "./http.js";

const E = ENDPOINTS.employees;
const R = ENDPOINTS.reports;
const V = ENDPOINTS.visitor;
const A = ENDPOINTS.admin;

/** HR — main admin only. */
export const employeeService = {
  list: (params) => http.get(E.root, params), // { data, pagination }
  get: (id) => http.get(E.byId(id)).then((r) => r?.data),
  create: (body) => http.post(E.root, body),
  update: (id, body) => http.put(E.byId(id), body),
  remove: (id) => http.delete(E.byId(id)),
  toggle: (id) => http.patch(`${E.byId(id)}/toggle`),
  stats: () => http.get(E.stats).then((r) => r?.data),
  alerts: (params) => http.get(E.alerts, params).then((r) => r?.data || []),
  upload: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return http.upload(E.upload, fd);
  },
  template: () => http.get(E.template, undefined, { responseType: "blob" }),
};

/** params: { period: daily|weekly|monthly|yearly } or { from, to } */
export const reportService = {
  preview: (params) => http.get(R.preview, params).then((r) => r?.data),
  spreadsheet: (params, format = "xlsx") => http.get(R.spreadsheet, { ...params, format }, { responseType: "blob" }),
  pdf: (params) => http.get(R.pdf, params, { responseType: "blob" }),
};

export const visitorService = {
  track: (body) => http.post(V.track, body),
  total: () => http.get(V.total).then((r) => r?.totalVisitors ?? 0),
  unique: (limit) => http.get(V.unique, limit ? { limit } : undefined).then((r) => r?.visitors || []),
  daily: () => http.get(V.daily).then((r) => r?.dailyVisitors || []),
  get: (id) => http.get(V.byId(id)).then((r) => r?.visitor),
};

export const securityConfigService = {
  get: () => http.get(A.securityConfig).then((r) => r?.data),
  update: (inactivityLimitMinutes) => http.put(A.securityConfig, { inactivityLimitMinutes }),
};

/** Live CRM numbers for the admin overview (main admin only on the backend). */
export const dashboardService = {
  summary: () => http.get(ENDPOINTS.analytics.dashboardSummary).then((r) => r?.data || null),
};

/** Registered students (admin). */
export const studentService = {
  list: () => http.get(ENDPOINTS.students.root).then((r) => r?.data || r?.students || (Array.isArray(r) ? r : [])),
  /** One page from the server: { students, total, pages }. Filters: search, fromDate, toDate (YYYY-MM-DD). */
  page: ({ page = 1, limit = 10, search, fromDate, toDate } = {}) =>
    http
      .get(ENDPOINTS.students.root, { page, limit, search: search || undefined, fromDate: fromDate || undefined, toDate: toDate || undefined })
      .then((r) => ({ students: r?.students || [], total: r?.pagination?.total ?? 0, pages: r?.pagination?.pages ?? 1 })),
  remove: (id) => http.delete(ENDPOINTS.students.byId(id)),
  /** Every student matching the filters, in one request (Excel export). */
  all: ({ search, fromDate, toDate } = {}) =>
    http.get(ENDPOINTS.students.root, { search: search || undefined, fromDate: fromDate || undefined, toDate: toDate || undefined }).then((r) => r?.students || []),
  /** The logged-in student's own profile. */
  me: () => http.get(ENDPOINTS.students.me).then((r) => r?.student || r?.data || null),
  /** Courses the logged-in student applied to. */
  appliedCourses: () => http.get(ENDPOINTS.students.appliedCourses).then((r) => r?.courses || r?.data || []),
};

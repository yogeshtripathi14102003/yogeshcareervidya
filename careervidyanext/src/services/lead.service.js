// Leads (CRM). The backend scopes every call: a counsellor only ever gets
// their own leads, whatever params are sent.
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { http } from "./http.js";

const L = ENDPOINTS.leads;

export const leadService = {
  /** { data, total, stats: [{_id: status, count}], totalPages, currentPage } */
  list: (params) => http.get(L.root, params),
  get: (id) => http.get(L.byId(id)),
  update: (id, body) => http.put(L.byId(id), body),
  timeline: (id) => http.get(L.timeline(id)),
  scoreBreakdown: (params) => http.get(L.scoreBreakdown, params),
  /** Counsellor work list: { data, total, totalOverall, stats, todayStats, todayDateIST } */
  counsellorList: (params) => http.get(L.counselorLeads, params),
};

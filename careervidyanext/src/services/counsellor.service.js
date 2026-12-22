// Counsellor self-service + team calls (the backend scopes to the signed-in counsellor).
import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { http } from "./http.js";

const C = ENDPOINTS.counselor;
const data = (r) => r?.data ?? r;

export const counsellorService = {
  me: () => http.get(C.me).then(data),
  myAnalytics: (params) => http.get(C.analyticsMe, params).then(data),
  myHours: () => http.get(C.hoursSummaryMe).then(data),
  myTeam: () => http.get(C.myTeam).then(data),
  /** Team leads may read their members' numbers; the backend checks the team. */
  analyticsFor: (id) => http.get(C.analyticsById(id)).then(data),
  hoursFor: (id) => http.get(C.hoursSummaryById(id)).then(data),
  notifications: () => http.get(C.notifications).then(data),
  markNotificationsRead: () => http.patch(C.notificationsRead),
};

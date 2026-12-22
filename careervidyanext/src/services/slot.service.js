import { ENDPOINTS } from "@/lib/api";
import { http } from "./http.js";

const S = ENDPOINTS.slot;
const list = (r) => r?.data || [];

/** Counselling slots. available()/book() are public; the rest are staff-only. */
export const slotService = {
  available: () => http.get(S.available).then(list),
  book: (slotId, booking) => http.put(S.book(slotId), booking),

  all: () => http.get(S.adminAll).then(list),
  create: (body) => http.post(S.add, body),
  update: (id, body) => http.put(S.update(id), body),
  remove: (id) => http.delete(S.remove(id)),
  approve: (slotId, bookingId) => http.put(S.approve(slotId), { bookingId }),
  reject: (slotId, bookingId, rejectionReason = "") => http.put(S.reject(slotId), { bookingId, rejectionReason }),
};

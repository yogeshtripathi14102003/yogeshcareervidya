import Lead from "../models/counselor/Lead.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The ways one Indian mobile number is commonly stored in imported lead
 * sheets ("9876543210", "+919876543210", "91 98765 43210", "09876543210" …).
 * An $in over these stays index-friendly (Lead has an index on phone).
 */
export const phoneVariants = (phone) => {
  const d = String(phone || "").replace(/\D/g, "").slice(-10);
  if (d.length !== 10) return [];
  const a = d.slice(0, 5);
  const b = d.slice(5);
  return [d, `0${d}`, `91${d}`, `+91${d}`, `+91 ${d}`, `91 ${d}`, `+91-${d}`, `${a} ${b}`, `+91 ${a} ${b}`, `91 ${a} ${b}`];
};

/** Mongo $or clauses that match a lead by email (any letter case) or phone (any common format). */
export const contactClauses = ({ email, phone }) => {
  const or = [];
  const e = String(email || "").trim();
  if (e) or.push({ email: new RegExp(`^${escapeRegex(e)}$`, "i") });
  const variants = phoneVariants(phone);
  if (variants.length) or.push({ phone: { $in: variants } });
  return or;
};

/**
 * Looks up a Lead by email or phone. Returns null if no match, or if the
 * matched lead has no counselor assigned yet (nobody to notify).
 */
export const findAssignedLeadByContact = async ({ email, phone }) => {
  const or = contactClauses({ email, phone });
  if (!or.length) return null;

  return Lead.findOne({ $or: or, assignedTo: { $ne: null } })
    .sort({ createdAt: -1 }) // most recent match if somehow more than one
    .select("_id name phone course city state universityName assignedTo lastVisitedAt")
    .lean();
};

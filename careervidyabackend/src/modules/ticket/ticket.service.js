import Ticket from "../../../models/counselor/Ticket.js";
import { getViewableCounselorIds } from "../../../utilities/teamScope.js";
import { ApiError } from "../../common/utils/ApiError.js";

const isAdmin = (u) => u.role === "admin" || u.role === "subadmin";

// WRITE scope: admin/subadmin, or the counselor who owns the ticket (team leads can't edit their team's).
const assertCanWrite = (user, ticket) => {
  if (!isAdmin(user) && String(ticket.counselorId) !== String(user._id)) throw ApiError.forbidden("Access denied");
};

const mustExist = (t) => {
  if (!t) throw ApiError.notFound("Ticket not found");
  return t;
};

// READ scope: a counselor sees their own tickets, a team lead also their team's.
const assertCanSee = async (user, ticket) => {
  if (isAdmin(user)) return;
  const viewable = await getViewableCounselorIds(user);
  if (!viewable.map(String).includes(String(ticket.counselorId?._id || ticket.counselorId))) throw ApiError.forbidden("Access denied");
};

export const ticketService = {
  async create(user, input) {
    const data = { ...input, status: "Open" };
    if (user.role === "counselor") data.counselorId = user._id; // never trust a client-supplied id
    return Ticket.create(data);
  },

  async list(user, { counselorId }) {
    const filter = isAdmin(user)
      ? counselorId ? { counselorId } : {}
      : { counselorId: { $in: await getViewableCounselorIds(user) } };
    return Ticket.find(filter).populate("userId counselorId", "name email").sort({ createdAt: -1 }).lean();
  },

  async getById(user, id) {
    const t = mustExist(await Ticket.findById(id).populate("userId counselorId", "name email").lean());
    await assertCanSee(user, t);
    return t;
  },

  async update(user, id, changes) {
    const t = mustExist(await Ticket.findById(id).select("counselorId").lean());
    assertCanWrite(user, t);
    if (!isAdmin(user)) {
      delete changes.counselorId;
      delete changes.userId;
    }
    // nested description fields are merged, not replaced wholesale
    const { description, ...rest } = changes;
    const $set = { ...rest };
    for (const [k, v] of Object.entries(description || {})) $set[`description.${k}`] = v;
    return Ticket.findByIdAndUpdate(id, { $set }, { new: true, runValidators: true }).lean();
  },

  remove: async (id) => mustExist(await Ticket.findByIdAndDelete(id).lean()),

  async message(ticketId, message) {
    const t = await Ticket.findByIdAndUpdate(
      ticketId,
      { $push: { adminMessages: { message, sentAt: new Date(), isReadByCounselor: false } } },
      { new: true }
    ).lean();
    return mustExist(t).adminMessages;
  },

  async resolve(user, ticketId, { summary, finalNotes }) {
    assertCanWrite(user, mustExist(await Ticket.findById(ticketId).select("counselorId").lean()));
    return Ticket.findByIdAndUpdate(
      ticketId,
      { $set: { status: "Resolved", resolution: { resolvedBy: user._id, resolvedAt: new Date(), summary, finalNotes } } },
      { new: true }
    ).lean();
  },

  // Broadcasts are stored on every ticket (same sub-document _id everywhere).
  async broadcast(message) {
    const entry = { message, sentAt: new Date(), isRead: false };
    const result = await Ticket.updateMany({}, { $push: { globalMessages: entry } });
    return { entry, count: result.modifiedCount };
  },

  async listBroadcasts() {
    const latest = await Ticket.findOne({ "globalMessages.0": { $exists: true } }, { globalMessages: 1 }).sort({ createdAt: -1 }).lean();
    return (latest?.globalMessages || []).sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt));
  },

  removeBroadcast: async (id) => (await Ticket.updateMany({}, { $pull: { globalMessages: { _id: id } } })).modifiedCount,
};

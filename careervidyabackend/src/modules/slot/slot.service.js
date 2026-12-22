// Seat counts are only ever changed with single atomic MongoDB updates, so two
// people booking the last seat at the same moment can never both succeed.
import mongoose from "mongoose";
import Slot from "../../../models/Admin/Slot.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { messaging } from "../../common/services/messaging/index.js";
import { logger } from "../../config/logger.js";
import { approvalEmail, rejectionEmail } from "./slot.emails.js";
import { STATUS } from "./slot.constants.js";

const today = () => new Date().toISOString().split("T")[0];
const withSeats = (s) => ({ ...s, remainingSeats: s.totalSeats - s.bookedSeats, isFull: s.bookedSeats >= s.totalSeats });

// isBooked is derived from the counters — recompute it server-side in one pipeline update.
const syncIsBooked = (id) =>
  Slot.updateOne({ _id: id }, [
    { $set: { bookedSeats: { $max: [0, "$bookedSeats"] } } },
    { $set: { isBooked: { $gte: ["$bookedSeats", "$totalSeats"] } } },
  ]);

const mail = (payload) =>
  payload.to && messaging.queue.email(payload).catch((err) => logger.warn("Slot email failed", { err: err.message }));

// Email + (once Twilio keys are set) WhatsApp/SMS confirmation.
const confirmBooking = (slot, b) => {
  mail(approvalEmail(slot, b));
  if (b?.studentMobile) {
    messaging
      .notify({ channels: ["whatsapp", "sms"], to: b.studentMobile, template: "slotBooked", data: { name: (b.studentName || "").split(" ")[0], date: slot.date, time: slot.time } })
      .catch(() => {});
  }
};

const loadOr404 = async (id) => {
  const slot = await Slot.findById(id);
  if (!slot) throw ApiError.notFound("Slot not found");
  return slot;
};

export const slotService = {
  async listAll() {
    const slots = await Slot.find().sort({ date: 1, time: 1 }).lean();
    return slots.map(withSeats);
  },

  async listAvailable() {
    const slots = await Slot.find({ date: { $gte: today() }, $expr: { $lt: ["$bookedSeats", "$totalSeats"] } })
      .select("date time totalSeats bookedSeats")
      .sort({ date: 1, time: 1 })
      .lean();
    return slots.map(({ _id, date, time, totalSeats, bookedSeats }) => ({
      _id, date, time, totalSeats, bookedSeats, remainingSeats: totalSeats - bookedSeats,
    }));
  },

  async create({ date, time, totalSeats = 1 }) {
    if (await Slot.exists({ date, time })) throw ApiError.badRequest("Slot for this date & time already exists");
    return Slot.create({ date, time, totalSeats, bookedSeats: 0, isBooked: false });
  },

  async update(id, changes) {
    const filter = { _id: id };
    // Can't shrink below the seats already taken.
    if (changes.totalSeats !== undefined) filter.$expr = { $lte: ["$bookedSeats", changes.totalSeats] };
    const slot = await Slot.findOneAndUpdate(filter, { $set: changes }, { new: true, runValidators: true });
    if (!slot) {
      await loadOr404(id);
      throw ApiError.badRequest("Total seats cannot be less than seats already booked");
    }
    await syncIsBooked(id);
    return Slot.findById(id).lean();
  },

  async remove(id) {
    const slot = await Slot.findByIdAndDelete(id).lean();
    if (!slot) throw ApiError.notFound("Slot not found");
  },

  async book(id, input) {
    const booking = { ...input, description: input.description || "", city: input.city || "", status: STATUS.PENDING, bookedAt: new Date() };
    const slot = await Slot.findOneAndUpdate(
      {
        _id: id,
        date: { $gte: today() },
        $expr: { $lt: ["$bookedSeats", "$totalSeats"] },
        // the same number can't fill several seats of one slot
        bookings: { $not: { $elemMatch: { studentMobile: input.studentMobile, status: { $ne: STATUS.REJECTED } } } },
      },
      {
        $push: { bookings: booking },
        $inc: { bookedSeats: 1 },
        // top-level fields mirror the latest booking (older admin views read them)
        $set: { ...booking, status: STATUS.PENDING },
      },
      { new: true }
    ).lean();

    if (!slot) {
      const s = await Slot.findById(id).lean();
      if (!s) throw ApiError.notFound("Slot not found");
      if (s.date < today()) throw ApiError.badRequest("This slot is in the past. Please pick another slot.");
      if (s.bookedSeats >= s.totalSeats) throw ApiError.badRequest(`This slot is fully booked. No seats remaining for ${s.date} at ${s.time}.`);
      throw ApiError.conflict("You have already booked this slot.");
    }
    await syncIsBooked(id);
    return { date: slot.date, time: slot.time, remainingSeats: slot.totalSeats - slot.bookedSeats, bookingStatus: STATUS.PENDING };
  },

  async approve(id, { bookingId } = {}) {
    const now = new Date();
    if (bookingId) {
      const slot = await Slot.findOneAndUpdate(
        { _id: id, bookings: { $elemMatch: { _id: new mongoose.Types.ObjectId(bookingId), status: { $ne: STATUS.APPROVED } } } },
        { $set: { "bookings.$.status": STATUS.APPROVED, actionTakenAt: now } },
        { new: true }
      ).lean();
      if (!slot) {
        const s = await loadOr404(id);
        const b = s.bookings.id(bookingId);
        throw b ? ApiError.badRequest("Already approved") : ApiError.notFound("Booking not found");
      }
      const b = slot.bookings.find((x) => String(x._id) === bookingId);
      confirmBooking(slot, b);
      return slot;
    }

    // Legacy single-booking slots (no bookings[] entry)
    const slot = await Slot.findOneAndUpdate({ _id: id, status: { $ne: STATUS.APPROVED } }, { $set: { status: STATUS.APPROVED, actionTakenAt: now } }, { new: true }).lean();
    if (!slot) {
      await loadOr404(id);
      throw ApiError.badRequest("Already approved");
    }
    confirmBooking(slot, slot);
    return slot;
  },

  async reject(id, { bookingId, rejectionReason = "" } = {}) {
    const now = new Date();
    if (bookingId) {
      const before = await Slot.findOneAndUpdate(
        { _id: id, bookings: { $elemMatch: { _id: new mongoose.Types.ObjectId(bookingId), status: { $ne: STATUS.REJECTED } } } },
        { $set: { "bookings.$.status": STATUS.REJECTED, actionTakenAt: now }, $inc: { bookedSeats: -1 } },
        { new: false } // need the booking as it was, for the email
      ).lean();
      if (!before) {
        const s = await loadOr404(id);
        throw s.bookings.id(bookingId) ? ApiError.badRequest("Already rejected") : ApiError.notFound("Booking not found");
      }
      await syncIsBooked(id);
      mail(rejectionEmail(before, before.bookings.find((x) => String(x._id) === bookingId), rejectionReason));
      return Slot.findById(id).lean();
    }

    // Legacy single-booking slots
    const before = await Slot.findOneAndUpdate(
      { _id: id, status: { $ne: STATUS.REJECTED } },
      {
        $set: {
          status: STATUS.REJECTED, rejectionReason, actionTakenAt: now,
          studentName: "", studentEmail: "", studentMobile: "", course: "", branch: "", description: "", city: "",
        },
        $inc: { bookedSeats: -1 },
      },
      { new: false }
    ).lean();
    if (!before) {
      await loadOr404(id);
      throw ApiError.badRequest("Already rejected");
    }
    await syncIsBooked(id);
    mail(rejectionEmail(before, before, rejectionReason));
    return Slot.findById(id).lean();
  },
};

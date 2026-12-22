import mongoose from "mongoose";
import Coupon from "../../../models/Admin/Coupon.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { escapeRegex } from "../../common/utils/crypto.js";
import Student from "../../../models/user/AuthModel.js";
import Lead from "../../../models/counselor/Lead.js";
import { contactClauses } from "../../../utilities/leadMatching.js";
import { notifyCounselor } from "../../../utilities/notifyCounselor.js";
import { ADMITTED_STATUS, LOST_STATUSES } from "../../../constant/leadStatus.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const page = ({ page = 1, limit = 10 } = {}) => ({ page, limit, skip: (page - 1) * limit });
const pagination = (p, total) => ({ page: p.page, limit: p.limit, total, totalPages: Math.ceil(total / p.limit) });

const statusOf = (c, now = new Date()) => (!c.isActive ? "disabled" : now > c.validUntil ? "expired" : "active");
const withMeta = (c, now = new Date()) => ({
  ...c,
  status: statusOf(c, now),
  daysLeft: Math.max(0, Math.ceil((new Date(c.validUntil) - now) / DAY_MS)),
  remainingUses: c.usageLimit != null ? Math.max(0, c.usageLimit - c.usedCount) : null, // null = unlimited
});

const round2 = (n) => Math.round(n * 100) / 100;
const discountFor = (c, price) => {
  let d = c.discountType === "percentage" ? (price * c.discountValue) / 100 : c.discountValue;
  if (c.discountType === "percentage" && c.maxDiscountAmount) d = Math.min(d, c.maxDiscountAmount);
  return round2(Math.min(d, price));
};

// "still redeemable" — no usage limit, or usage below it
const UNDER_LIMIT = { $or: [{ $eq: [{ $ifNull: ["$usageLimit", null] }, null] }, { $lt: ["$usedCount", "$usageLimit"] }] };

const mustFind = async (q) => {
  const c = await q;
  if (!c) throw ApiError.notFound("Coupon not found");
  return c;
};

const evaluate = async ({ code, courseId, universityId, price, userId }) => {
  const coupon = await Coupon.findOne({ code, course: courseId, university: universityId, isActive: true }).lean();
  if (!coupon) throw ApiError.notFound("Invalid coupon");
  const now = new Date();
  if (now < coupon.validFrom || now > coupon.validUntil) throw ApiError.badRequest("Coupon expired");
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) throw ApiError.badRequest("Coupon usage limit reached");
  const uses = coupon.usedBy.filter((u) => String(u.user) === String(userId)).length;
  if (uses >= coupon.perUserLimit) throw ApiError.badRequest("You already used this coupon");
  const discount = discountFor(coupon, price);
  return { coupon, quote: { originalPrice: price, discount, finalPrice: round2(price - discount) } };
};

const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
/** "20% off (up to ₹5,000)" or "₹4,000 off" */
export const couponLabel = (c) =>
  c.discountType === "percentage"
    ? `${c.discountValue}% off${c.maxDiscountAmount ? ` (up to ${inr(c.maxDiscountAmount)})` : ""}`
    : `${inr(c.discountValue)} off`;

const courseNameOf = (c) => c?.name || c?.title || "";

/** A coupon anyone can use right now (active, in date, under its usage limit), with course + university. */
const findUsable = (filter) => {
  const now = new Date();
  return Coupon.findOne({ ...filter, isActive: true, validFrom: { $lte: now }, validUntil: { $gte: now }, $expr: UNDER_LIMIT })
    .populate({ path: "course", select: "title name slug" })
    .populate({ path: "university", select: "name slug universityImage" })
    .select("code discountType discountValue maxDiscountAmount validUntil course university")
    .lean();
};

/** Public view of one coupon (what the sign-up form / coupons page shows). */
const publicView = (c) => ({
  code: c.code,
  label: couponLabel(c),
  discountType: c.discountType,
  discountValue: c.discountValue,
  maxDiscountAmount: c.maxDiscountAmount ?? null,
  validUntil: c.validUntil,
  daysLeft: Math.max(0, Math.ceil((new Date(c.validUntil) - new Date()) / DAY_MS)),
  course: c.course ? { _id: c.course._id, name: courseNameOf(c.course), slug: c.course.slug || "" } : null,
  university: c.university ? { _id: c.university._id, name: c.university.name, slug: c.university.slug || "", image: c.university.universityImage || "" } : null,
});

/** What gets stored on the student / lead when a coupon is applied. */
const snapshotOf = (c) => ({
  code: c.code,
  couponId: c._id,
  label: couponLabel(c),
  discountType: c.discountType,
  discountValue: c.discountValue,
  maxDiscountAmount: c.maxDiscountAmount,
  course: courseNameOf(c.course),
  university: c.university?.name || "",
  universityId: c.university?._id,
  validUntil: c.validUntil,
  appliedAt: new Date(),
});

const cleanCode = (code) => String(code || "").trim().toUpperCase().slice(0, 30);

export const couponService = {
  /** Website: details of a code the student typed (404 when it is wrong, expired or used up). */
  async lookup(code) {
    const c = cleanCode(code) && (await findUsable({ code: cleanCode(code) }));
    if (!c) throw ApiError.notFound("This coupon code is invalid or has expired");
    return publicView(c);
  },

  /** Snapshot to store for a code, or null when the code is not usable. */
  async snapshotFor(code) {
    const c = cleanCode(code) && (await findUsable({ code: cleanCode(code) }));
    return c ? snapshotOf(c) : null;
  },

  /**
   * Logged-in student applies a coupon from the coupons page: saved on their profile,
   * copied to their open lead and their counsellor is told.
   */
  async claim(code, userId) {
    const c = await findUsable({ code: cleanCode(code) });
    if (!c) throw ApiError.notFound("This coupon code is invalid or has expired");
    const snapshot = snapshotOf(c);
    const university = c.university ? { id: c.university._id, name: c.university.name, slug: c.university.slug || "" } : undefined;

    const student = await Student.findByIdAndUpdate(
      userId,
      { $set: { coupon: snapshot, ...(university && { interestedUniversity: university }) } },
      { new: true }
    ).select("name email mobileNumber").lean();
    if (!student) throw ApiError.notFound("Account not found");

    const or = contactClauses({ email: student.email, phone: student.mobileNumber });
    if (or.length) {
      const lead = await Lead.findOneAndUpdate(
        { $or: or, status: { $nin: [ADMITTED_STATUS, ...LOST_STATUSES] } },
        { $set: { coupon: snapshot, ...(snapshot.university && { universityName: snapshot.university }) } },
        { sort: { createdAt: -1 }, new: true }
      ).select("assignedTo").lean();
      if (lead?.assignedTo) {
        notifyCounselor(lead.assignedTo, {
          type: "coupon_applied",
          title: "Coupon Applied",
          message: `${student.name || "Your lead"} applied coupon ${snapshot.code} (${snapshot.label}) for ${[snapshot.course, snapshot.university].filter(Boolean).join(" at ")}.`,
          lead: lead._id,
          meta: { code: snapshot.code },
        }).catch(() => {});
      }
    }
    return publicView(c);
  },


  async create(input, adminId) {
    const payload = { ...input, createdBy: adminId };
    if (payload.discountType !== "percentage") delete payload.maxDiscountAmount;
    // The model generates the code; retry on the (very rare) collision.
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await Coupon.create(payload);
      } catch (err) {
        if (!(err.code === 11000 && err.keyPattern?.code)) throw err;
      }
    }
    throw ApiError.internal("Coupon code generate nahi ho paya, dobara try karo");
  },

  async list({ course, university, status, search, ...q }) {
    const p = page(q);
    const now = new Date();
    const filter = {
      ...(course && { course }),
      ...(university && { university }),
      ...(search && { code: { $regex: `^${escapeRegex(search.toUpperCase())}` } }),
      ...(status === "active" && { isActive: true, validUntil: { $gte: now } }),
      ...(status === "expired" && { isActive: true, validUntil: { $lt: now } }),
      ...(status === "disabled" && { isActive: false }),
    };
    const [rows, total] = await Promise.all([
      Coupon.find(filter).populate("course", "title name").populate("university", "name").select("-usedBy").sort({ createdAt: -1 }).skip(p.skip).limit(p.limit).lean(),
      Coupon.countDocuments(filter),
    ]);
    return { data: rows.map((c) => withMeta(c, now)), pagination: pagination(p, total) };
  },

  async listByCourse(courseId) {
    const rows = await Coupon.find({ course: courseId }).populate("university", "name").select("-usedBy").sort({ createdAt: -1 }).lean();
    const now = new Date();
    return rows.map((c) => withMeta(c, now));
  },

  // Website coupons page — only coupons usable right now, no private fields.
  async listPublic({ course, university, limit = 20 }) {
    const now = new Date();
    const rows = await Coupon.find({
      isActive: true,
      validFrom: { $lte: now },
      validUntil: { $gte: now },
      $expr: UNDER_LIMIT,
      ...(course && { course }),
      ...(university && { university }),
    })
      .populate({ path: "course", select: "title name slug" })
      .populate({ path: "university", select: "name universityName universityImage logo logoUrl image slug" })
      .select("code discountType discountValue maxDiscountAmount validUntil usageLimit usedCount course university")
      .sort({ validUntil: 1 })
      .limit(limit)
      .lean();
    return rows.map(({ usedCount, ...c }) => ({
      ...c,
      label: couponLabel(c),
      daysLeft: Math.max(0, Math.ceil((new Date(c.validUntil) - now) / DAY_MS)),
      remainingUses: c.usageLimit != null ? Math.max(0, c.usageLimit - usedCount) : null,
    }));
  },

  async getById(id) {
    return withMeta(await mustFind(Coupon.findById(id).populate("course", "title name").populate("university", "name").select("-usedBy").lean()));
  },

  async update(id, changes) {
    const coupon = await mustFind(Coupon.findById(id));
    const type = changes.discountType ?? coupon.discountType;
    const value = changes.discountValue ?? coupon.discountValue;
    if (type === "percentage" && value > 100) throw ApiError.badRequest("Discount 100 se zyada nahi ho sakta");
    if (changes.usageLimit != null && changes.usageLimit < coupon.usedCount) {
      throw ApiError.badRequest(`Usage limit ${coupon.usedCount} se kam nahi ho sakti (itni baar use ho chuka hai)`);
    }
    if (changes.validUntil && changes.validUntil <= coupon.validFrom) {
      throw ApiError.badRequest("validUntil, validFrom ke baad ki date honi chahiye");
    }
    if (changes.maxDiscountAmount === null) changes.maxDiscountAmount = undefined;
    coupon.set(changes);
    await coupon.save(); // runs the model's validators too
    return coupon;
  },

  // A coupon that has been used is kept for the audit trail — disable it instead.
  async remove(id) {
    const coupon = await mustFind(Coupon.findById(id).select("usedCount"));
    if (coupon.usedCount > 0) throw ApiError.conflict("Ye coupon use ho chuka hai, delete nahi ho sakta. Isse band (disable) kar do.");
    await coupon.deleteOne();
  },

  async toggle(id) {
    // atomic flip
    const c = await mustFind(Coupon.findByIdAndUpdate(id, [{ $set: { isActive: { $not: "$isActive" } } }], { new: true }).select("isActive").lean());
    return c.isActive;
  },

  async usage(id, q) {
    const coupon = await mustFind(Coupon.findById(id).populate("usedBy.user", "name email").populate("university", "name").populate("course", "title name").lean());
    const p = page(q);
    const usedBy = [...coupon.usedBy].sort((a, b) => new Date(b.usedAt) - new Date(a.usedAt)).slice(p.skip, p.skip + p.limit);
    const { code, course, university, usedCount, usageLimit, validUntil } = coupon;
    return { data: { code, course, university, usedCount, usageLimit, validUntil, usedBy }, pagination: pagination(p, coupon.usedBy.length) };
  },

  /** Checkout preview — does not consume the coupon. */
  quote: async (input, userId) => (await evaluate({ ...input, userId })).quote,

  /** Redeem after payment succeeds. All limits are re-checked in ONE atomic update. */
  async apply({ orderId, ...input }, userId) {
    const { coupon, quote } = await evaluate({ ...input, userId });
    const now = new Date();
    const user = new mongoose.Types.ObjectId(String(userId));
    const redeemed = await Coupon.findOneAndUpdate(
      {
        _id: coupon._id,
        isActive: true,
        validFrom: { $lte: now },
        validUntil: { $gte: now },
        $expr: {
          $and: [UNDER_LIMIT, { $lt: [{ $size: { $filter: { input: "$usedBy", as: "u", cond: { $eq: ["$$u.user", user] } } } }, "$perUserLimit"] }],
        },
      },
      { $inc: { usedCount: 1 }, $push: { usedBy: { user, orderId: orderId || undefined } } },
      { new: true }
    ).lean();
    if (!redeemed) throw ApiError.badRequest("Coupon ab use nahi ho sakta (limit poori ho gayi ya expire ho gaya)");
    return quote;
  },
};

// Website visit counter (one document per IP). Every write is a single atomic
// update — the old read-modify-save lost counts under concurrent requests.
import Visitor from "../../../models/Admin/Visitor.js";
import { ApiError } from "../../common/utils/ApiError.js";

const MAX_PAGES_PER_VISITOR = 200; // stops junk `page` values growing one doc toward Mongo's 16 MB limit

export const visitorService = {
  async track(ip, userAgent, { page, browser, device, os, referrer }) {
    const now = new Date();
    const touch = { $set: { isReturning: true, lastVisitedAt: now } };

    // 1) returning visitor, page already known
    let r = await Visitor.updateOne({ ip, "pages.page": page }, { ...touch, $inc: { visits: 1, "pages.$.count": 1 } });
    if (r.matchedCount) return { isNew: false };

    // 2) returning visitor, new page (while under the cap)
    r = await Visitor.updateOne(
      { ip, [`pages.${MAX_PAGES_PER_VISITOR - 1}`]: { $exists: false } },
      { ...touch, $inc: { visits: 1 }, $push: { pages: { page, count: 1 } } }
    );
    if (r.matchedCount) return { isNew: false };

    // 3) first visit (insert only if this IP doesn't exist yet)
    r = await Visitor.updateOne(
      { ip },
      { $setOnInsert: { ip, userAgent, browser, device, os, referrer, visits: 1, pages: [{ page, count: 1 }], isReturning: false, lastVisitedAt: now } },
      { upsert: true }
    );
    if (r.upsertedCount) return { isNew: true };

    // 4) known IP that already hit the page cap — just count the visit
    await Visitor.updateOne({ ip }, { ...touch, $inc: { visits: 1 } });
    return { isNew: false };
  },

  async totalVisits() {
    const [r] = await Visitor.aggregate([{ $group: { _id: null, total: { $sum: "$visits" } } }]);
    return r?.total || 0;
  },

  unique: ({ limit = 1000 } = {}) => Visitor.find().select("_id ip visits lastVisitedAt").sort({ lastVisitedAt: -1 }).limit(limit).lean(),

  daily: () =>
    Visitor.aggregate([
      { $group: { _id: { date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } } }, count: { $sum: 1 } } },
      { $sort: { _id: -1 } },
      { $limit: 365 },
    ]),

  async getById(id) {
    const v = await Visitor.findById(id).lean();
    if (!v) throw ApiError.notFound("Visitor not found");
    return v;
  },
};

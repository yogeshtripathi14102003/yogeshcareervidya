import StateDistrict from "../../../models/Admin/StateDistrictmodel.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { cache } from "../../common/services/cache.service.js";

const KEY = "location:";

// States/districts almost never change and are hit by every signup form — cache for a day.
export const locationService = {
  states: () => cache.wrap(`${KEY}states`, 86400, async () => (await StateDistrict.find().select("state -_id").sort({ state: 1 }).lean()).map((s) => s.state)),

  async districts(state) {
    const list = await cache.wrap(`${KEY}d:${state.toLowerCase()}`, 86400, async () => {
      const doc = await StateDistrict.findOne({ state }).collation({ locale: "en", strength: 2 }).select("districts").lean();
      return doc ? doc.districts : null;
    });
    if (!list) throw ApiError.notFound("State not found");
    return list;
  },

  // Merge: new districts are added, existing ones kept. One atomic upsert per state.
  async bulkUpsert(rows) {
    const ops = rows.map(({ state, districts }) => ({
      updateOne: { filter: { state }, update: { $addToSet: { districts: { $each: districts } } }, upsert: true },
    }));
    const r = await StateDistrict.bulkWrite(ops, { ordered: false });
    await cache.invalidatePrefix(KEY);
    return { inserted: r.upsertedCount, updated: r.matchedCount };
  },
};

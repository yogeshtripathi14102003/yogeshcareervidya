import Banner from "../../../models/Admin/bannerModel.js";
import cloudinary from "../../../config/cloudinary.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { cache } from "../../common/services/cache.service.js";
import { logger } from "../../config/logger.js";

const KEY = "banner:";
const FIELDS = "title position linkUrl isActive startDate endDate desktopImage.url mobileImage.url createdAt";

// The site's slider reads `link`; the model stores `linkUrl`. Expose both.
const present = (b) => (b ? { ...b, link: b.linkUrl } : b);

const destroy = (...images) =>
  Promise.all(
    images.filter((i) => i?.public_id).map((i) =>
      cloudinary.uploader.destroy(i.public_id).catch((err) => logger.warn("Cloudinary destroy failed", { id: i.public_id, err: err.message }))
    )
  );

const fresh = () => cache.invalidatePrefix(KEY);

export const bannerService = {
  async listAll() {
    const rows = await Banner.find().select(FIELDS).sort({ createdAt: -1 }).lean();
    return rows.map(present);
  },

  // Cached per position (the old cache served HERO banners for STRIP requests and vice versa).
  listActive(position) {
    return cache.wrap(`${KEY}active:${position || "ALL"}`, 300, async () => {
      const now = new Date();
      const filter = {
        isActive: true,
        startDate: { $lte: now },
        $or: [{ endDate: { $gte: now } }, { endDate: null }],
        ...(position && { position }),
      };
      const rows = await Banner.find(filter).select(FIELDS).sort({ createdAt: -1 }).lean();
      return rows.map(present);
    });
  },

  async create(input, { desktopImage, mobileImage }) {
    // (uploads from a failed request are cleaned up by the upload middleware)
    if (!desktopImage || !mobileImage) throw ApiError.badRequest("Desktop and Mobile images are required");
    const doc = await Banner.create({ ...input, desktopImage, mobileImage });
    await fresh();
    return present(doc.toObject());
  },

  async update(id, changes, { desktopImage, mobileImage }) {
    const existing = await Banner.findById(id).lean();
    if (!existing) throw ApiError.notFound("Banner not found");
    const $set = { ...changes, ...(desktopImage && { desktopImage }), ...(mobileImage && { mobileImage }) };
    const doc = await Banner.findByIdAndUpdate(id, { $set }, { new: true, runValidators: true }).lean();
    // Old images are removed only after the new ones are saved.
    await destroy(desktopImage && existing.desktopImage, mobileImage && existing.mobileImage);
    await fresh();
    return present(doc);
  },

  async remove(id) {
    const doc = await Banner.findByIdAndDelete(id).lean();
    if (!doc) throw ApiError.notFound("Banner not found");
    await destroy(doc.desktopImage, doc.mobileImage);
    await fresh();
  },
};

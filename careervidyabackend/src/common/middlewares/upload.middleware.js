// Cloudinary uploads with consistent errors.
//   router.post("/", ...guards.admin, imageUpload({ folder: "banners", fields: ["desktopImage", "mobileImage"] }), handler)
// Uploaded files land on req.files[field][0] with .path = Cloudinary secure URL, .filename = public_id.
import createUploader from "../../../multer.js";
import cloudinary from "../../../config/cloudinary.js";
import { logger } from "../../config/logger.js";
import { ApiError } from "../utils/ApiError.js";

const toApiError = (err, maxFileSizeMB) => {
  if (err.code === "LIMIT_FILE_SIZE") return new ApiError(413, `File too large (max ${maxFileSizeMB} MB)`);
  if (err.name === "MulterError") return ApiError.badRequest(err.message);
  if (err.http_code) return new ApiError(502, "File upload failed, please try again"); // Cloudinary
  return ApiError.badRequest(err.message || "Upload failed"); // fileFilter rejections
};

export const fileUpload = ({ folder, fields, maxFileSizeMB = 5 }) => {
  const mw = createUploader({ folder, maxFileSizeMB, maxFiles: fields.length }).fields(
    fields.map((name) => ({ name, maxCount: 1 }))
  );
  return (req, res, next) =>
    mw(req, res, (err) => {
      if (err) {
        discardUploads(req); // e.g. 2nd file too large after the 1st was stored
        return next(toApiError(err, maxFileSizeMB));
      }
      // If the request fails later (validation, not found, DB error) delete what we just uploaded.
      res.on("finish", () => {
        if (res.statusCode >= 400) discardUploads(req);
      });
      next();
    });
};

// Image-only fields (field names must contain "image" or "logo" so multer.js enforces jpg/png/webp).
export const imageUpload = fileUpload;

// public_id/url pair as stored by our models.
export const fileRef = (file) => (file ? { url: file.path, public_id: file.filename || file.public_id } : undefined);
export const firstFile = (req, field) => req.files?.[field]?.[0];

export const discardUploads = (req) => {
  const files = Object.values(req.files || {}).flat();
  for (const f of files) {
    const id = f.filename || f.public_id;
    if (!id) continue;
    const resource_type = /\.(pdf|docx?)$/i.test(f.originalname || "") ? "raw" : "image";
    cloudinary.uploader.destroy(id, { resource_type }).catch((err) => logger.warn("Orphan upload cleanup failed", { id, err: err.message }));
  }
};

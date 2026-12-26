// Admin resume / document viewer: streams the stored file back from our own API,
// so the admin panel can show it inside the page.
//  • Works for PDFs that Cloudinary refuses to deliver publicly (PDFs uploaded as
//    "image" are blocked with 401 on this account): falls back to a signed API download.
//  • Only fetches from our own Cloudinary cloud (no open proxy).
import cloudinary from "../../../config/cloudinary.js";
import Application from "../../../models/Admin/applyModel.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { logger } from "../../config/logger.js";

export const FILE_FIELDS = ["resume", "additionalDocument"];
const TYPES = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
};

/** https://res.cloudinary.com/<cloud>/<image|raw>/upload/v123/<public_id>.<ext> → parts. */
function parseCloudinary(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  if (u.hostname !== "res.cloudinary.com") return null;
  const m = decodeURIComponent(u.pathname).match(/^\/([^/]+)\/(image|raw|video)\/upload\/(?:[^/]*\/)*?(?:v\d+\/)?(.+)$/);
  if (!m) return null;
  const [, cloud, resourceType, rest] = m;
  const ext = (rest.match(/\.([a-z0-9]+)$/i)?.[1] || "").toLowerCase();
  // raw files keep the extension in the public id; image ones don't
  const publicId = resourceType === "raw" ? rest : rest.replace(/\.[a-z0-9]+$/i, "");
  return { cloud, resourceType, publicId, ext };
}

async function tryFetch(url) {
  const res = await fetch(url, { redirect: "follow" }).catch(() => null);
  return res?.ok ? res : null;
}

export async function streamApplicationFile(id, field, res) {
  if (!FILE_FIELDS.includes(field)) throw ApiError.badRequest("Unknown file");
  const app = await Application.findById(id).select(`name ${field}`).lean();
  if (!app) throw ApiError.notFound("Application not found");
  const url = String(app[field] || "").replace(/^http:\/\//, "https://");
  if (!url) throw ApiError.notFound("No file uploaded");

  const c = parseCloudinary(url);
  const ourCloud = cloudinary.config().cloud_name;
  if (!c || c.cloud !== ourCloud) throw ApiError.badRequest("File is not stored on our file server");

  // 1) public link, 2) same link URL-encoded, 3) signed API download (bypasses the PDF block)
  let file = (await tryFetch(url)) || (await tryFetch(encodeURI(decodeURI(url))));
  if (!file) {
    try {
      const signed = cloudinary.utils.private_download_url(c.publicId, c.resourceType === "raw" ? "" : c.ext, {
        resource_type: c.resourceType, type: "upload", expires_at: Math.floor(Date.now() / 1000) + 120,
      });
      file = await tryFetch(signed);
    } catch (err) {
      logger.warn("Signed download failed", { id, field, err: err.message });
    }
  }
  if (!file) throw ApiError.notFound("This file is no longer on the file server. Ask the applicant to send it again.");

  // Small files (≤10 MB): read fully, then tell the type from the first bytes
  // (older raw uploads have no extension in their name).
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf) || c.ext || "bin";
  const safeName = `${String(app.name || "applicant").replace(/[^\w.-]+/g, "_").slice(0, 60)}-${field}.${ext}`;
  res.setHeader("Content-Type", TYPES[ext] || "application/octet-stream");
  res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Length", buf.length);
  res.end(buf);
}

/** File type from magic bytes. */
function sniff(b) {
  if (b.length < 4) return "";
  if (b.slice(0, 4).toString("latin1") === "%PDF") return "pdf";
  if (b[0] === 0x50 && b[1] === 0x4b) return "docx"; // zip container (docx)
  if (b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0) return "doc";
  if (b[0] === 0xff && b[1] === 0xd8) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.slice(0, 4).toString("latin1") === "RIFF" && b.slice(8, 12).toString("latin1") === "WEBP") return "webp";
  if (b.slice(0, 3).toString("latin1") === "GIF") return "gif";
  return "";
}

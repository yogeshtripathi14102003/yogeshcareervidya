import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "./config/cloudinary.js";

// Anything not in this list is refused (no svg/html/js/exe — those could be served as active content).
// fileFilter rejections are client errors (400), not server errors
const badFile = (message) => Object.assign(new Error(message), { statusCode: 400 });

const SAFE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif", "avif", "pdf", "doc", "docx", "xls", "xlsx", "csv"];

const createUploader = ({
  folder = "applications",
  maxFileSizeMB = 20,
  maxFiles = 5,
  allowedTypes, // optional per-route allowlist, e.g. ["jpg","png","webp"]
} = {}) => {
  const allowedForRoute = (allowedTypes?.length ? allowedTypes : SAFE_EXTENSIONS).map((t) => t.toLowerCase());

  const allowedExtensions = {
    resume: ["pdf", "doc", "docx"],
    additionalDocument: ["pdf", "doc", "docx", "jpg", "jpeg", "png", "webp"],
    image: ["jpg", "jpeg", "png", "webp"],
    syllabusPdf: ["pdf"], // ✅ NEW (explicit)
  };

  const storage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => {
      const ext = file.originalname.split(".").pop().toLowerCase();
      // Safe public id: letters, digits, - and _ only ("NEW CV (1).pdf" → "NEW-CV-1"),
      // so the file link never breaks on spaces or brackets.
      const baseName =
        file.originalname
          .replace(/\.[^/.]+$/, "")
          .replace(/[^A-Za-z0-9_-]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 80) || "file";

      // ===============================
      // 📄 RAW FILES (PDF / DOC)
      // ===============================
      if (
        file.fieldname === "syllabusPdf" ||
        ext === "pdf" ||
        ext === "doc" ||
        ext === "docx"
      ) {
        return {
          folder: `${folder}/documents`,
          public_id: `${Date.now()}-${baseName}.${ext}`, // raw files keep the extension (correct type when opened)
          resource_type: "raw",        // 🔥 FIX
          access_mode: "public",       // 🔥 FIX
        };
      }

      // ===============================
      // 🖼️ IMAGES
      // ===============================
      return {
        folder,
        public_id: `${Date.now()}-${baseName}`,
        resource_type: "image",
      };
    },
  });

  return multer({
    storage,

    fileFilter: (req, file, cb) => {
      const ext = file.originalname.split(".").pop().toLowerCase();

      // Resume validation
      if (file.fieldname === "resume") {
        if (!allowedExtensions.resume.includes(ext)) {
          return cb(badFile("Resume must be PDF, DOC, or DOCX"));
        }
      }

      // Additional document validation
      if (file.fieldname === "additionalDocument") {
        if (!allowedExtensions.additionalDocument.includes(ext)) {
          return cb(badFile("Additional document file type not allowed"));
        }
      }

      // Syllabus PDF validation
      if (file.fieldname === "syllabusPdf") {
        if (!allowedExtensions.syllabusPdf.includes(ext)) {
          return cb(badFile("Syllabus must be a PDF file"));
        }
      }

      // Image validation
      if (
        file.fieldname.toLowerCase().includes("image") ||
        file.fieldname.toLowerCase().includes("logo")
      ) {
        if (!allowedExtensions.image.includes(ext)) {
          return cb(badFile("Images must be JPG, PNG, or WEBP"));
        }
      }

      if (!allowedForRoute.includes(ext)) {
        return cb(badFile(`File type .${ext} is not allowed`));
      }

      cb(null, true);
    },

    limits: {
      fileSize: maxFileSizeMB * 1024 * 1024,
      files: maxFiles,
    },
  });
};

export default createUploader;

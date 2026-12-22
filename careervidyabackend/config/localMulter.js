import multer from "multer";
import fs from "fs";
import crypto from "crypto";
import path from "path";

const createLocalUploader = ({
  folder = "uploads/documents",
  maxFileSizeMB = 20,
  maxFiles = 20,
} = {}) => {
  // ✅ Folder auto-create
  if (!fs.existsSync(folder)) {
    fs.mkdirSync(folder, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, folder);
    },
    filename: (req, file, cb) => {
      // 128-bit random name: these are Aadhaar/PAN scans served from /uploads, so the URL must not be guessable
      // (the old "<timestamp>-<original name>" was). The original name is kept in the DB (fileName).
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "");
      cb(null, `${crypto.randomBytes(16).toString("hex")}${ext}`);
    },
  });

  const fileFilter = (req, file, cb) => {
    const ext = file.originalname.split(".").pop().toLowerCase();
    const allowed = ["pdf", "doc", "docx", "jpg", "jpeg", "png", "webp"];

    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(Object.assign(new Error("Only PDF, DOC, DOCX, JPG, PNG, WEBP allowed"), { statusCode: 400 }), false);
    }
  };

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: maxFileSizeMB * 1024 * 1024,
      files: maxFiles,
    },
  });
};

export default createLocalUploader;
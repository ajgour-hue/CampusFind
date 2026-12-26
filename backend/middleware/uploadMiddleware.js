import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";
import cloudinary, { configureCloudinary, isCloudinaryConfigured } from "../config/cloudinary.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_DIR = path.resolve(__dirname, "..", "uploads");

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const EXT_MAP = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    const err = new Error("Only JPEG, PNG, WEBP, or GIF image files are allowed.");
    err.statusCode = 400;
    return cb(err, false);
  }
  cb(null, true);
};

export const uploadPhoto = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },
});

const verifyImageMagicBytes = (buffer) => {
  if (!buffer || buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47)
    return true;
  // GIF: 47 49 46 38
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38)
    return true;
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  )
    return true;
  return false;
};

export const uploadReportImage = async (file, req) => {
  if (!file) return { photoUrl: "", photoPublicId: "" };

  if (!verifyImageMagicBytes(file.buffer)) {
    const err = new Error("Invalid or corrupted image file.");
    err.statusCode = 400;
    throw err;
  }

  // Use Cloudinary when credentials are configured
  if (isCloudinaryConfigured()) {
    configureCloudinary();
    const folder = process.env.CLOUDINARY_FOLDER || "campusfind/reports";
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
          transformation: [{ width: 1200, height: 1200, crop: "limit" }, { quality: "auto" }],
        },
        (error, uploaded) => {
          if (error) return reject(error);
          resolve(uploaded);
        }
      );
      stream.end(file.buffer);
    });

    return {
      photoUrl: result.secure_url,
      photoPublicId: `cloudinary:${result.public_id}`,
    };
  }

  // Safe local disk fallback when Cloudinary credentials are not provided
  const ext = EXT_MAP[file.mimetype] || ".jpg";
  const filename = `report-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const targetPath = path.join(UPLOADS_DIR, filename);
  await fs.promises.writeFile(targetPath, file.buffer);

  const baseUrl = `${req.protocol}://${req.get("host")}`;
  return {
    photoUrl: `${baseUrl}/uploads/${filename}`,
    photoPublicId: `local:${filename}`,
  };
};

export const deleteReportImage = async (photoPublicId) => {
  if (!photoPublicId) return;
  try {
    if (photoPublicId.startsWith("cloudinary:") && isCloudinaryConfigured()) {
      configureCloudinary();
      const id = photoPublicId.slice("cloudinary:".length);
      await cloudinary.uploader.destroy(id);
    } else if (photoPublicId.startsWith("local:")) {
      const filename = path.basename(photoPublicId.slice("local:".length));
      const fullPath = path.join(UPLOADS_DIR, filename);
      if (fs.existsSync(fullPath)) {
        await fs.promises.unlink(fullPath);
      }
    }
  } catch (err) {
    console.warn("Could not remove old report image:", err.message);
  }
};

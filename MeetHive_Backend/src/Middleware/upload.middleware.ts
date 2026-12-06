/**
 * @module src/Middleware/upload.middleware.ts
 * @description Multer configuration for memory-based image uploads.
 */

import multer from "multer";

import HttpError from "../Utils/httpError.js";

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const storage = multer.memoryStorage();

const avatarUpload = multer({
  storage,
  limits: {
    fileSize: MAX_AVATAR_SIZE,
    files: 1,
    fields: 5,
    fieldSize: 10 * 1024,
  },
  fileFilter: (_request, file, callback) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      callback(
        new HttpError(400, "Only JPEG, PNG and WebP images are allowed.")
      );
      return;
    }

    callback(null, true);
  },
});

export const uploadAvatar = avatarUpload;

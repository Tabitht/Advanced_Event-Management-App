/**
 * @module src/Services/cloudinary.service.ts
 * @description Cloudinary implementation of the media storage service.
 */

import { fileTypeFromBuffer } from "file-type";

import cloudinary, { isCloudinaryConfigured } from "../Config/cloudinary.js";

import type {
  IStorageService,
  StoredImage,
} from "../Interfaces/Services/storage.service.interface.js";

import logger from "../Config/logger.js";
import HttpError from "../Utils/httpError.js";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

const AVATAR_FOLDER = "meethive/avatars";

class CloudinaryService implements IStorageService {
  /**
   * Uploads an avatar to Cloudinary.
   *
   * File content is inspected rather than trusting the client-provided
   * MIME type.
   */
  async uploadAvatar(buffer: Buffer): Promise<StoredImage> {
    if (!isCloudinaryConfigured) {
      throw new HttpError(503, "Avatar uploads are temporarily unavailable.");
    }

    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw new HttpError(400, "Please provide a valid image.");
    }

    if (buffer.length > MAX_AVATAR_SIZE) {
      throw new HttpError(413, "Avatar image must not exceed 5 MB.");
    }

    const detectedType = await fileTypeFromBuffer(buffer);

    if (!detectedType || !ALLOWED_IMAGE_TYPES.has(detectedType.mime)) {
      throw new HttpError(400, "Only JPEG, PNG and WebP images are allowed.");
    }

    try {
      const result = await new Promise<{
        secure_url: string;
        public_id: string;
        format: string;
        bytes: number;
      }>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: AVATAR_FOLDER,
            resource_type: "image",
            unique_filename: true,
            overwrite: false,
            transformation: [
              {
                width: 512,
                height: 512,
                crop: "limit",
                quality: "auto",
                fetch_format: "auto",
              },
            ],
          },
          (error, uploadResult) => {
            if (error || !uploadResult) {
              reject(error ?? new Error("Cloudinary upload failed."));
              return;
            }

            resolve(uploadResult);
          }
        );

        uploadStream.end(buffer);
      });

      logger.info(
        {
          event: "storage.avatar.uploaded",
          publicId: result.public_id,
          bytes: result.bytes,
        },
        "Avatar uploaded successfully."
      );

      return {
        secureUrl: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        bytes: result.bytes,
      };
    } catch (error) {
      logger.error(
        {
          event: "storage.avatar.upload_failed",
          errorName: error instanceof Error ? error.name : "UnknownError",
        },
        "Cloudinary avatar upload failed."
      );

      throw new HttpError(
        502,
        "Unable to upload avatar image. Please try again."
      );
    }
  }

  /**
   * Deletes an image using its Cloudinary public ID.
   */
  async deleteImage(publicId: string): Promise<void> {
    if (!publicId.trim()) {
      throw new TypeError("A valid Cloudinary public ID is required.");
    }

    if (!isCloudinaryConfigured) {
      throw new HttpError(503, "Image storage is temporarily unavailable.");
    }

    try {
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        invalidate: true,
      });

      if (result.result !== "ok" && result.result !== "not found") {
        throw new Error("Cloudinary did not confirm image deletion.");
      }

      logger.info(
        {
          event: "storage.image.deleted",
          publicId,
          result: result.result,
        },
        "Cloudinary image deletion processed."
      );
    } catch (error) {
      logger.error(
        {
          event: "storage.image.deletion_failed",
          publicId,
          errorName: error instanceof Error ? error.name : "UnknownError",
        },
        "Cloudinary image deletion failed."
      );

      throw new HttpError(502, "Unable to delete the stored image.");
    }
  }
}

export default CloudinaryService;

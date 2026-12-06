/**
 * @module src/Interfaces/Services/storage.service.interface.ts
 * @description Contract for external media storage providers.
 */

export interface StoredImage {
  secureUrl: string;
  publicId: string;
  format: string;
  bytes: number;
}

export interface IStorageService {
  uploadAvatar(buffer: Buffer): Promise<StoredImage>;

  deleteImage(publicId: string): Promise<void>;
}

export default IStorageService;

/**
 * @module src/Utils/emailPayloadEncryption.ts
 * @description Utility functions for encrypting and decrypting email payloads.
 */

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import { env } from "../Config/env.js";

import type { EmailPayload } from "../Interfaces/Utils/emailPayload.interface.js";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const VERSION = "v1";

const getEncryptionKey = (): Buffer => {
  const key = Buffer.from(env.EMAIL_OUTBOX_ENCRYPTION_KEY, "base64");

  if (key.length !== 32) {
    throw new Error("Invalid email outbox encryption key.");
  }

  return key;
};

const isEmailPayload = (value: unknown): value is EmailPayload => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const payload = value as Record<string, unknown>;

  return (
    typeof payload.subject === "string" &&
    typeof payload.html === "string" &&
    typeof payload.text === "string"
  );
};

export const encryptEmailPayload = (payload: EmailPayload): string => {
  if (!isEmailPayload(payload)) {
    throw new TypeError("Invalid email payload.");
  }

  const iv = randomBytes(IV_LENGTH);

  const cipher = createCipheriv(ALGORITHM, getEncryptionKey(), iv);

  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");

  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);

  const authTag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted.toString("base64"),
  ].join(".");
};

export const decryptEmailPayload = (encryptedPayload: string): EmailPayload => {
  if (typeof encryptedPayload !== "string" || encryptedPayload.length === 0) {
    throw new TypeError("A valid encrypted email payload is required.");
  }

  const parts = encryptedPayload.split(".");

  if (parts.length !== 4) {
    throw new Error("Invalid encrypted email payload.");
  }

  const [version, encodedIv, encodedAuthTag, encodedData] = parts;

  if (version !== VERSION || !encodedIv || !encodedAuthTag || !encodedData) {
    throw new Error("Invalid encrypted email payload.");
  }

  const iv = Buffer.from(encodedIv, "base64");
  const authTag = Buffer.from(encodedAuthTag, "base64");
  const encrypted = Buffer.from(encodedData, "base64");

  if (
    iv.length !== IV_LENGTH ||
    authTag.length !== AUTH_TAG_LENGTH ||
    encrypted.length === 0
  ) {
    throw new Error("Invalid encrypted email payload.");
  }

  const decipher = createDecipheriv(ALGORITHM, getEncryptionKey(), iv);

  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  const parsed: unknown = JSON.parse(decrypted.toString("utf8"));

  if (!isEmailPayload(parsed)) {
    throw new Error("Invalid decrypted email payload.");
  }

  return parsed;
};

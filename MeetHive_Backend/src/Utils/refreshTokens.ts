/**
 * @module src/Utils/refreshTokens.ts
 * @description Cryptographic utilities for authentication tokens.
 *
 * This module is deliberately independent of database operations.
 */

import { createHash, randomBytes, randomUUID } from "node:crypto";

/**
 * Generates a cryptographically secure opaque token.
 *
 * @param bytes Number of random bytes to generate.
 * @returns A hexadecimal token.
 *
 * 64 bytes produce a 128-character hexadecimal token.
 */
export const generateToken = (bytes = 64): string => {
  if (!Number.isSafeInteger(bytes) || bytes < 32 || bytes > 128) {
    throw new RangeError(
      "Token byte length must be an integer between 32 and 128."
    );
  }

  return randomBytes(bytes).toString("hex");
};

/**
 * Generates a unique refresh-token family identifier.
 *
 * Every token created during a refresh-token rotation
 * must retain the original family identifier.
 */
export const generateTokenFamilyId = (): string => {
  return randomUUID();
};

/**
 * Hashes an opaque token using SHA-256.
 *
 * Only the hash should be persisted in the database.
 * The raw token should only be delivered to the client.
 */
export const hashToken = (token: string): string => {
  if (typeof token !== "string" || token.length === 0) {
    throw new TypeError("A non-empty token is required.");
  }

  return createHash("sha256").update(token, "utf8").digest("hex");
};

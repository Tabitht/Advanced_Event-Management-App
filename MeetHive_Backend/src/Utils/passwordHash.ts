/**
 * Utility functions for hashing and verifying passwords using argon2.
 * @module src/Utils/passwordHash.ts
 */
import argon2 from "argon2";

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
};

export const hashPassword = async (password: string): Promise<string> => {
  if (typeof password !== "string" || password.length === 0) {
    throw new TypeError("A non-empty password is required.");
  }

  return argon2.hash(password, ARGON2_OPTIONS);
};

export const verifyPassword = async (
  hashedPassword: string,
  plainPassword: string
): Promise<boolean> => {
  if (
    typeof hashedPassword !== "string" ||
    hashedPassword.length === 0 ||
    typeof plainPassword !== "string" ||
    plainPassword.length === 0
  ) {
    return false;
  }

  return argon2.verify(hashedPassword, plainPassword);
};

/**
 * @module src/Utils/jwt.ts
 * @description Secure JWT generation and verification utilities.
 */

import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";

import { Role } from "@prisma/client";

import { env } from "../Config/env.js";

// TYPES

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

// VALIDATION HELPERS

/**
 * Checks whether a value is a valid application role.
 */
const isValidRole = (value: unknown): value is Role => {
  return (
    value === Role.USER || value === Role.ORGANIZER || value === Role.ADMIN
  );
};

// JWT GENERATION

/**
 * Generates a signed access token.
 *
 * @param user Authenticated user's ID and role.
 * @returns Signed JWT.
 */
export const generateAccessToken = (user: {
  id: string;
  role: Role;
}): string => {
  if (!user.id.trim()) {
    throw new TypeError("A valid user ID is required.");
  }

  const payload = {
    sub: user.id,
    role: user.role,
  };

  const options: SignOptions = {
    algorithm: "HS256",
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
    expiresIn: env.ACCESS_TOKEN_EXPIRES_IN,
  };

  return jwt.sign(payload, env.JWT_SECRET, options);
};

// JWT VERIFICATION

/**
 * Verifies an access token and validates its payload.
 *
 * @param token JWT received from the client.
 * @returns Validated access-token payload.
 *
 * @throws JsonWebTokenError when the token is invalid.
 * @throws TokenExpiredError when the token has expired.
 */
export const verifyAccessToken = (token: string): AccessTokenPayload => {
  if (!token || typeof token !== "string") {
    throw new TypeError("A valid access token is required.");
  }

  const decoded = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  });

  if (typeof decoded === "string") {
    throw new jwt.JsonWebTokenError("Invalid access token payload.");
  }

  const payload: JwtPayload = decoded;

  if (
    typeof payload.sub !== "string" ||
    payload.sub.length === 0 ||
    !isValidRole(payload.role)
  ) {
    throw new jwt.JsonWebTokenError("Invalid access token payload.");
  }

  return {
    sub: payload.sub,
    role: payload.role,
  };
};

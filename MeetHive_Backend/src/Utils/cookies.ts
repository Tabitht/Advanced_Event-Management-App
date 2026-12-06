/**
 * @module src/Utils/cookies.ts
 * @description Utilities for managing authentication cookies.
 */

import type { CookieOptions, Response } from "express";

import { env } from "../Config/env.js";

const getAuthCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/v1/auth",
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
});

export const setAuthCookie = (
  response: Response,
  refreshToken: string
): void => {
  if (typeof refreshToken !== "string" || refreshToken.length === 0) {
    throw new TypeError("A valid refresh token is required.");
  }

  response.cookie("refreshToken", refreshToken, {
    ...getAuthCookieOptions(),
    maxAge: env.REFRESH_TOKEN_EXPIRES_IN * 1000,
  });
};

export const clearAuthCookie = (response: Response): void => {
  response.clearCookie("refreshToken", getAuthCookieOptions());
};

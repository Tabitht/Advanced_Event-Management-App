/**
 * @module src/Middleware/auth.middleware.ts
 * @description Middleware for authenticating requests using JWT.
 */

import type { Response, NextFunction } from "express";

import logger from "../Config/logger.js";
import { verifyAccessToken } from "../Utils/jwt.js";
import HttpError from "../Utils/httpError.js";
import type { AuthenticationRequest } from "../Types/user.types.js";

/**
 * @function authenticate
 * @description Authenticates requests using JWT access tokens.
 */
const authenticate = (
  request: AuthenticationRequest,
  _response: Response,
  next: NextFunction
): void => {
  const authHeader = request.headers.authorization;

  if (!authHeader) {
    next(new HttpError(401, "Unauthorized, please log in to continue"));
    return;
  }

  // Bearer authentication requires exactly one non-empty token.
  const bearerMatch = /^Bearer\s+(\S+)$/i.exec(authHeader);

  if (!bearerMatch) {
    next(new HttpError(401, "Missing or invalid authorization header"));
    return;
  }

  const token = bearerMatch[1];

  if (!token) {
    next(new HttpError(401, "Missing or invalid authorization header"));
    return;
  }

  try {
    const decoded = verifyAccessToken(token);

    request.user = {
      id: decoded.sub,
      role: decoded.role,
    };

    next();
  } catch (error) {
    logger.warn({ err: error }, "Access token verification failed");

    next(new HttpError(401, "Invalid or expired access token"));
  }
};

export default authenticate;

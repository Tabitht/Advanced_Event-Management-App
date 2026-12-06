/**
 * @module src/Middleware/csrf.middleware.ts
 * @description Protects cookie-authenticated endpoints against cross-site requests.
 */

import type { Request, Response, NextFunction } from "express";

import { env } from "../Config/env.js";
import HttpError from "../Utils/httpError.js";

const getTrustedOrigin = (): string => {
  try {
    return new URL(env.FRONTEND_URL).origin;
  } catch {
    throw new Error("FRONTEND_URL must be a valid absolute URL.");
  }
};

const csrfProtection = (
  request: Request,
  _response: Response,
  next: NextFunction
): void => {
  const origin = request.get("origin");
  const fetchSite = request.get("sec-fetch-site");

  // Explicitly reject requests identified by the browser as cross-site.
  if (fetchSite?.toLowerCase() === "cross-site") {
    next(new HttpError(403, "Cross-site request rejected."));
    return;
  }

  // Browser requests carrying an Origin header must match our frontend.
  if (origin) {
    let requestOrigin: string;

    try {
      requestOrigin = new URL(origin).origin;
    } catch {
      next(new HttpError(403, "Invalid request origin."));
      return;
    }

    if (requestOrigin !== getTrustedOrigin()) {
      next(new HttpError(403, "Request origin is not allowed."));
      return;
    }
  }

  /*
   * Requests without Origin are allowed for non-browser clients such as
   * Postman and server-to-server integrations.
   *
   * Browser cross-site requests are separately rejected through
   * Sec-Fetch-Site when that header is available.
   */

  next();
};

export default csrfProtection;

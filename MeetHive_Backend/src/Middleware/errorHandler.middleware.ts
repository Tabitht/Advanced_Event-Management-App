/**
 * @module src/Middleware/errorHandler.middleware.ts
 * @description Centralized application error handler.
 */

import type { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

import HttpError from "../Utils/httpError.js";
import logger from "../Config/logger.js";
import { env } from "../Config/env.js";

interface NormalizedError {
  status: number;
  message: string;
}

const normalizeError = (error: unknown): NormalizedError => {
  if (error instanceof HttpError) {
    return {
      status: error.status,
      message:
        error.status >= 500 && env.NODE_ENV === "production"
          ? "Internal server error"
          : error.message,
    };
  }

  if (error instanceof ZodError) {
    const message = error.issues
      .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
      .join(", ");

    return {
      status: 400,
      message,
    };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        return {
          status: 409,
          message: "A record with this value already exists.",
        };

      case "P2025":
        return {
          status: 404,
          message: "The requested record was not found.",
        };

      case "P2003":
        return {
          status: 400,
          message: "The request violates a related record constraint.",
        };

      case "P2034":
        return {
          status: 409,
          message:
            "The request could not be completed due to a transaction conflict. Please try again.",
        };

      case "P2024":
        return {
          status: 503,
          message: "The database is temporarily unavailable.",
        };

      default:
        return {
          status: 500,
          message: "Internal server error",
        };
    }
  }

  if (error instanceof Error) {
    return {
      status: 500,
      message:
        env.NODE_ENV === "production" ? "Internal server error" : error.message,
    };
  }

  return {
    status: 500,
    message: "Internal server error",
  };
};

const errorHandler = (
  error: unknown,
  request: Request,
  response: Response,
  next: NextFunction
): void => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const normalizedError = normalizeError(error);
  const requestIdHeader = response.getHeader("X-Request-ID");

  const requestId =
    typeof requestIdHeader === "string" ? requestIdHeader : undefined;

  const logContext = {
    err: error,
    requestId,
    method: request.method,
    url: request.originalUrl,
    statusCode: normalizedError.status,
  };

  if (normalizedError.status >= 500) {
    logger.error(logContext, "Request failed");
  } else {
    logger.warn(logContext, "Request rejected");
  }

  response.status(normalizedError.status).json({
    message: normalizedError.message,
    ...(requestId ? { requestId } : {}),
  });
};

export default errorHandler;

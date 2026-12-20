/**
 * @module src/Controllers/v1/health.controllers.ts
 * @description Handles application liveness and readiness checks.
 */

import type { Request, Response } from "express";

import prisma from "../../Config/prisma.js";
import logger from "../../Config/logger.js";

/**
 * Liveness check.
 *
 * Confirms that the application process is running.
 * It deliberately does not depend on the database.
 */
export const livenessCheck = (_request: Request, response: Response): void => {
  response.status(200).json({
    status: "success",
    message: "MeetHive API is alive.",
    data: {
      application: "up",
      timestamp: new Date().toISOString(),
    },
  });
};

/**
 * Readiness check.
 *
 * Confirms that the application can communicate with its database.
 * A failed database check means the instance is not ready to serve
 * database-dependent requests.
 */
export const readinessCheck = async (
  _request: Request,
  response: Response
): Promise<void> => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    response.status(200).json({
      status: "success",
      message: "MeetHive API is ready.",
      data: {
        application: "up",
        database: "up",
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error(
      {
        event: "health.readiness_check_failed",
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
      "Application readiness check failed."
    );

    response.status(503).json({
      status: "error",
      message: "Service temporarily unavailable.",
      data: {
        application: "up",
        database: "down",
        timestamp: new Date().toISOString(),
      },
    });
  }
};

/**
 * Backward-compatible health check.
 *
 * Existing clients using GET /api/v1/health retain the previous
 * database-dependent health-check behavior.
 */
export const healthCheck = readinessCheck;

/**
 * @module src/Controllers/v1/health.controllers.ts
 * @description Handles application health checks.
 */

import type { Request, Response } from "express";
import prisma from "../../Config/prisma.js";
import logger from "../../Config/logger.js";

export const healthCheck = async (
  _request: Request,
  response: Response
): Promise<void> => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    response.status(200).json({
      status: "success",
      message: "MeetHive API is healthy",
      data: {
        application: "up",
        database: "up",
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error({ err: error }, "Health check failed");

    response.status(503).json({
      status: "error",
      message: "Service temporarily unavailable",
      data: {
        application: "up",
        database: "down",
        timestamp: new Date().toISOString(),
      },
    });
  }
};

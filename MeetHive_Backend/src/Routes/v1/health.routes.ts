/**
 * @module src/Routes/v1/health.routes.ts
 * @description Application liveness and readiness routes.
 */

import { Router } from "express";

import {
  healthCheck,
  livenessCheck,
  readinessCheck,
} from "../../Controllers/v1/health.controllers.js";

const router = Router();

/**
 * @openapi
 * /api/v1/health:
 *   get:
 *     tags:
 *       - Health
 *     summary: Check API and database health
 *     description: Backward-compatible readiness check.
 *     responses:
 *       200:
 *         description: Application and database are healthy.
 *       503:
 *         description: Database is unavailable.
 */
router.get("/", healthCheck);

/**
 * @openapi
 * /api/v1/health/live:
 *   get:
 *     tags:
 *       - Health
 *     summary: Check application liveness
 *     description: Checks whether the application process is running. Does not depend on database connectivity.
 *     responses:
 *       200:
 *         description: Application process is alive.
 */
router.get("/live", livenessCheck);

/**
 * @openapi
 * /api/v1/health/ready:
 *   get:
 *     tags:
 *       - Health
 *     summary: Check application readiness
 *     description: Checks whether the application can communicate with its database.
 *     responses:
 *       200:
 *         description: Application is ready.
 *       503:
 *         description: Application is not ready to serve database-dependent requests.
 */
router.get("/ready", readinessCheck);

export default router;

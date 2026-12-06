/**
 * @module src/Routes/v1/health.routes.ts
 * @description Health-check routes.
 */

import { Router } from "express";
import { healthCheck } from "../../Controllers/v1/health.controllers.js";

const router = Router();

/**
 * @openapi
 * /api/v1/health:
 *   get:
 *     tags:
 *       - Health
 *     summary: Check API and database health
 *     description: Checks whether the MeetHive API is running and can successfully communicate with the database. This endpoint does not require authentication.
 *     responses:
 *       200:
 *         description: API and database are healthy.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: MeetHive API is healthy
 *                 data:
 *                   type: object
 *                   properties:
 *                     application:
 *                       type: string
 *                       example: up
 *                     database:
 *                       type: string
 *                       example: up
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *                       example: "2026-11-29T10:30:00.000Z"
 *       503:
 *         description: API is running, but the database is unavailable.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: error
 *                 message:
 *                   type: string
 *                   example: Service temporarily unavailable
 *                 data:
 *                   type: object
 *                   properties:
 *                     application:
 *                       type: string
 *                       example: up
 *                     database:
 *                       type: string
 *                       example: down
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *                       example: "2026-11-29T10:30:00.000Z"
 */
router.get("/", healthCheck);

export default router;

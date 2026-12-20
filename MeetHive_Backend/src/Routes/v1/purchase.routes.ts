/**
 * @module src/Routes/v1/purchase.routes.ts
 * @description Routes for tickets purchase and payments related endpoints.
 */
import { Router } from "express";
import authenticate from "../../Middleware/authenticate.middleware.js";
import validate from "../../Middleware/validation.middleware.js";
import { PurchaseSchema } from "../../ValidationSchemas/purchase.Schema.js";
import { purchaseTicketsController } from "../../Controllers/v1/purchase.controllers.js";

const router = Router();

/**
 * @swagger
 * /api/v1/events/{eventId}/purchase:
 *   post:
 *     summary: Create an order and initialize payment
 *     tags: [Purchases]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: eventId, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [ticketTypeId, quantity, payerEmail]
 *             properties:
 *               ticketTypeId: { type: string }
 *               quantity: { type: integer, minimum: 1, maximum: 10 }
 *               payerEmail: { type: string, format: email }
 *               attendeeEmails:
 *                 type: array
 *                 items: { type: string, format: email }
 *     responses:
 *       201: { description: Payment initialization returned }
 *       400: { description: Invalid purchase input }
 *       401: { description: Authentication required }
 *       409: { description: Inventory unavailable or concurrent conflict }
 */
router.post(
  "/:eventId/purchase",
  authenticate,
  validate(PurchaseSchema),
  purchaseTicketsController
);

export default router;

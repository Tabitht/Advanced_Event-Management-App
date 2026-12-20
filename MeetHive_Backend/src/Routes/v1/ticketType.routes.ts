import { Router } from "express";

import authenticate from "../../Middleware/authenticate.middleware.js";
import authorize from "../../Middleware/authorize.middleware.js";
import validate from "../../Middleware/validation.middleware.js";
import { ticketTypeController } from "../../Dependencies/index.js";
import {
  TicketTypeSchema,
  UpdateTicketTypeSchema,
} from "../../ValidationSchemas/ticketType.Schema.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Ticket Types
 *   description: Event ticket pricing and inventory configuration
 */

/**
 * @swagger
 * /api/v1/events/{eventId}/ticket-types:
 *   post:
 *     summary: Create a ticket type
 *     tags: [Ticket Types]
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
 *             required: [name, price, quantity]
 *             properties:
 *               name: { type: string, minLength: 2, maxLength: 100 }
 *               description: { type: string, maxLength: 2000 }
 *               price: { type: integer, minimum: 0, maximum: 100000000 }
 *               quantity: { type: integer, minimum: 1, maximum: 100000 }
 *               saleStartsAt: { type: string, format: date-time }
 *               saleEndsAt: { type: string, format: date-time }
 *               isActive: { type: boolean }
 *     responses:
 *       201: { description: Ticket type created }
 *       403: { description: Event ownership required }
 *   get:
 *     summary: List ticket types for an event
 *     tags: [Ticket Types]
 *     parameters:
 *       - { in: path, name: eventId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Ticket types returned }
 */
router.post(
  "/events/:eventId/ticket-types",
  authenticate,
  authorize("ORGANIZER"),
  validate(TicketTypeSchema),
  ticketTypeController.create
);
router.get("/events/:eventId/ticket-types", ticketTypeController.list);

/**
 * @swagger
 * /api/v1/ticket-types/{ticketTypeId}:
 *   put:
 *     summary: Update a ticket type
 *     tags: [Ticket Types]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: ticketTypeId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Ticket type updated }
 *       403: { description: Event ownership required }
 *       409: { description: Quantity is below committed inventory }
 */
router.put(
  "/ticket-types/:ticketTypeId",
  authenticate,
  authorize("ORGANIZER"),
  validate(UpdateTicketTypeSchema),
  ticketTypeController.update
);

export default router;

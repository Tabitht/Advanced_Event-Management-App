import { Router } from "express";

import authenticate from "../../Middleware/authenticate.middleware.js";
import authorize from "../../Middleware/authorize.middleware.js";
import validate from "../../Middleware/validation.middleware.js";
import validateQuery from "../../Middleware/queryValidation.middleware.js";
import { eventController } from "../../Dependencies/index.js";
import {
  CreateEventSchema,
  UpdateEventSchema,
  PublishEventSchema,
  EventListQuerySchema,
} from "../../ValidationSchemas/event.Schema.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Events
 *   description: Event lifecycle and discovery
 */

/**
 * @swagger
 * /api/v1/events:
 *   post:
 *     summary: Create an event
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, startAt, endAt, location]
 *             properties:
 *               title: { type: string, minLength: 5, maxLength: 200 }
 *               description: { type: string, maxLength: 5000 }
 *               category: { type: string, maxLength: 100 }
 *               location: { type: string, minLength: 5, maxLength: 300 }
 *               startAt: { type: string, format: date-time }
 *               endAt: { type: string, format: date-time }
 *               capacity: { type: integer, minimum: 1, maximum: 100000 }
 *     responses:
 *       201: { description: Event created }
 *       400: { description: Invalid event data }
 *       401: { description: Authentication required }
 *       403: { description: Organizer profile required or insufficient role }
 *   get:
 *     summary: List published events
 *     tags: [Events]
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, minimum: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 100 } }
 *       - { in: query, name: category, schema: { type: string } }
 *       - { in: query, name: search, schema: { type: string } }
 *       - { in: query, name: sortBy, schema: { type: string, enum: [createdAt, startAt] } }
 *       - { in: query, name: sortOrder, schema: { type: string, enum: [asc, desc] } }
 *     responses:
 *       200: { description: Published events returned }
 *       400: { description: Invalid query parameters }
 */
router.post(
  "/",
  authenticate,
  authorize("ORGANIZER"),
  validate(CreateEventSchema),
  eventController.create
);
router.get("/", validateQuery(EventListQuerySchema), eventController.list);

/**
 * @swagger
 * /api/v1/events/{eventId}:
 *   get:
 *     summary: Get a published event
 *     tags: [Events]
 *     parameters:
 *       - { in: path, name: eventId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Event returned }
 *       404: { description: Event not found }
 *   put:
 *     summary: Update an unpublished event
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: eventId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Event updated }
 *       403: { description: Event ownership required }
 *       409: { description: Published event cannot be modified }
 */
router.get("/:eventId", eventController.getById);
router.put(
  "/:eventId",
  authenticate,
  authorize("ORGANIZER"),
  validate(UpdateEventSchema),
  eventController.update
);

/**
 * @swagger
 * /api/v1/events/{eventId}/publish:
 *   patch:
 *     summary: Publish an event
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: eventId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Event published }
 *       403: { description: Event ownership required }
 */
router.patch(
  "/:eventId/publish",
  authenticate,
  authorize("ORGANIZER"),
  validate(PublishEventSchema),
  eventController.publish
);

/**
 * @swagger
 * /api/v1/events/{eventId}:
 *   delete:
 *     summary: Archive an event
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: eventId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Event archived }
 *       403: { description: Event ownership required }
 */
router.delete(
  "/:eventId",
  authenticate,
  authorize("ORGANIZER"),
  eventController.archive
);

export default router;

/**
 * @module src/Routes/.routes.ts
 * @description Routes for organizer-related endpoints.
 */

import { Router } from "express";
import authenticate from "../../Middleware/authenticate.middleware.js";
import validate from "../../Middleware/validation.middleware.js";
import { organizerController } from "../../Dependencies/index.js";
import {
  OrganizerProfileSchema,
  UpdateOrganizerSchema,
} from "../../ValidationSchemas/organizer.Schema.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Organizers
 *   description: Organizer profile lifecycle
 */

/**
 * @swagger
 * /api/v1/organizers/me:
 *   post:
 *     summary: Create the authenticated user's organizer profile
 *     tags: [Organizers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, minLength: 2, maxLength: 100 }
 *               bio: { type: string, maxLength: 2000 }
 *               logoUrl: { type: string, format: uri }
 *               bannerUrl: { type: string, format: uri }
 *     responses:
 *       201: { description: Organizer profile created }
 *       401: { description: Authentication required }
 *       409: { description: Organizer profile already exists }
 *   get:
 *     summary: Get the authenticated organizer profile
 *     tags: [Organizers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Organizer profile returned }
 *       404: { description: Organizer profile not found }
 */
router.post(
  "/me",
  authenticate,
  validate(OrganizerProfileSchema),
  organizerController.create
);

router.get("/me", authenticate, organizerController.getAuthenticated);

/**
 * @route PUT /api/v1/organizers/:organizerId
 * @description Updates an existing organizer profile
 * @access Private
 */
/**
 * @swagger
 * /api/v1/organizers/{organizerId}:
 *   put:
 *     summary: Update an organizer profile owned by the authenticated user
 *     tags: [Organizers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: organizerId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Organizer profile updated }
 *       403: { description: Organizer ownership required }
 *       404: { description: Organizer profile not found }
 */
router.put(
  "/:organizerId",
  authenticate,
  validate(UpdateOrganizerSchema),
  organizerController.update
);

/**
 * @route GET /api/v1/organizers
 * @description Retrieves all organizers
 * @access Public
 */
/**
 * @swagger
 * /api/v1/organizers:
 *   get:
 *     summary: List organizer profiles
 *     tags: [Organizers]
 *     responses:
 *       200: { description: Organizer profiles returned }
 */
router.get("/", organizerController.getAll);

/**
 * @route GET /api/v1/organizers/:organizerId
 * @description Retrieves a single organizer by its ID
 * @access Public
 */
/**
 * @swagger
 * /api/v1/organizers/{organizerId}:
 *   get:
 *     summary: Get a public organizer profile
 *     tags: [Organizers]
 *     parameters:
 *       - { in: path, name: organizerId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Organizer profile returned }
 *       404: { description: Organizer profile not found }
 */
router.get("/:organizerId", organizerController.getById);

export default router;

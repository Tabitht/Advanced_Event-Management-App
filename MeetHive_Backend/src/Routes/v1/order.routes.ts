import { Router } from "express";

import authenticate from "../../Middleware/authenticate.middleware.js";
import { orderController } from "../../Dependencies/order.controller.dependencies.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Customer order lifecycle and ownership
 */

/**
 * @swagger
 * /api/v1/orders:
 *   get:
 *     summary: List authenticated user's orders
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Orders returned }
 *       401: { description: Authentication required }
 */
router.get("/", authenticate, orderController.list);

/**
 * @swagger
 * /api/v1/orders/{orderId}:
 *   get:
 *     summary: Get an order owned by the authenticated user
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: orderId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Order returned }
 *       403: { description: Order ownership required }
 *       404: { description: Order not found }
 */
router.get("/:orderId", authenticate, orderController.getById);

export default router;

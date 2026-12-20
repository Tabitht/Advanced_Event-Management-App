/**
 * @module src/Routes/v1/payment.routes.ts
 * @description holds the routes for the payment feature
 */
import { Router } from "express";
import express from "express";
import authenticate from "../../Middleware/authenticate.middleware.js";
import {
  paystackWebhook,
  reconcilePayment,
} from "../../Controllers/v1/payment.controllers.js";

const router = Router();

/**
 * @swagger
 * /api/v1/payments/webhook/paystack:
 *   post:
 *     summary: Process a signed Paystack webhook
 *     tags: [Payments]
 *     description: Verifies the raw request signature and provider transaction before confirming payment.
 *     parameters:
 *       - in: header
 *         name: x-paystack-signature
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [event, data]
 *             properties:
 *               event: { type: string, enum: [charge.success] }
 *               data:
 *                 type: object
 *                 required: [reference]
 *                 properties:
 *                   reference: { type: string }
 *     responses:
 *       200: { description: Webhook processed }
 *       400: { description: Invalid webhook payload }
 *       401: { description: Invalid webhook signature }
 *       404: { description: Payment reference not found }
 *       409: { description: Payment or order state is inconsistent }
 *       502: { description: Provider verification failed }
 */
router.post(
  "/api/v1/payments/webhook/paystack",

  express.raw({
    type: "application/json",
  }),

  paystackWebhook
);

/**
 * @swagger
 * /api/v1/payments/reconcile/{reference}:
 *   post:
 *     summary: Reconcile an owned payment with Paystack
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reference
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Payment reconciliation completed }
 *       401: { description: Authentication required }
 *       403: { description: Payment ownership required }
 *       404: { description: Payment reference not found }
 *       409: { description: Payment or order state is inconsistent }
 *       502: { description: Provider verification failed }
 */
router.post(
  "/api/v1/payments/reconcile/:reference",
  authenticate,
  reconcilePayment
);

export default router;

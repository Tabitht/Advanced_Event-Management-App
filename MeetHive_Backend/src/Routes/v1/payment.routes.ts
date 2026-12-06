/**
 * @module src/Routes/v1/payment.routes.ts
 * @description holds the routes for the payment feature
 */
import { Router } from "express";
import express from "express";
import { paystackWebhook } from "../../Controllers/v1/payment.controllers.js";

const router = Router();

/**
 * @route POST /api/v1/payments/webhook/paystack
 * @description handles the webhook from paystack for payment events
 * @access Public
 */
router.post(
  "/api/v1/payments/webhook/paystack",

  express.raw({
    type: "application/json",
  }),

  paystackWebhook
);

export default router;

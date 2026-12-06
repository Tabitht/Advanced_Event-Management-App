/**
 * @module src/Controllers/v1/payment.controllers.ts
 * @description Handles Paystack webhook notifications.
 */

import type { Request, Response, NextFunction } from "express";
import { verifyPaystackSignature } from "../../Utils/paystackWebhook.js";
import { handlePaystackWebhook } from "../../Services/payment.services.js";

const paystackWebhook = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<Response | void> => {
  try {
    const signature = request.headers["x-paystack-signature"];

    if (typeof signature !== "string" || !Buffer.isBuffer(request.body)) {
      return response.status(400).json({
        message: "Invalid webhook request",
      });
    }

    const isValid = verifyPaystackSignature(request.body, signature);

    if (!isValid) {
      return response.status(401).json({
        message: "Invalid signature",
      });
    }

    let payload: unknown;

    try {
      payload = JSON.parse(request.body.toString("utf8")) as unknown;
    } catch {
      return response.status(400).json({
        message: "Invalid webhook JSON",
      });
    }

    await handlePaystackWebhook(payload);

    return response.sendStatus(200);
  } catch (error: unknown) {
    next(error);
  }
};

export { paystackWebhook };

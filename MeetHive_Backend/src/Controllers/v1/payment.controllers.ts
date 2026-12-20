/**
 * @module src/Controllers/v1/payment.controllers.ts
 * @description Handles Paystack webhook notifications.
 */

import type { Request, Response, NextFunction } from "express";
import { paymentService } from "../../Dependencies/index.js";
import type { AuthenticationRequest } from "../../Types/user.types.js";
import HttpError from "../../Utils/httpError.js";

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

    const isValid = paymentService.verifyWebhookSignature(
      request.body,
      signature
    );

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

    await paymentService.handlePaystackWebhook(payload);

    return response.sendStatus(200);
  } catch (error: unknown) {
    next(error);
  }
};

export { paystackWebhook };

const reconcilePayment = async (
  request: AuthenticationRequest,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = request.user?.id;
    const reference = request.params.reference;

    if (!userId) {
      throw new HttpError(401, "Authentication is required");
    }

    if (!reference) {
      throw new HttpError(400, "Payment reference is required");
    }

    await paymentService.reconcilePayment(reference, userId);
    response.status(200).json({
      success: true,
      message: "Payment reconciliation completed.",
    });
  } catch (error) {
    next(error);
  }
};

export { reconcilePayment };

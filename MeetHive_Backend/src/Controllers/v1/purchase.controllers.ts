/**
 * @module src/Controllers/v1/purchase.controllers.ts
 * @description Handles ticket purchase HTTP requests.
 */

import type { Response, NextFunction } from "express";
import type { AuthenticationRequest } from "../../Types/user.types.js";
import type { PurchaseTicketInput } from "../../ValidationSchemas/purchase.Schema.js";
import { initializeTicketPurchase } from "../../Services/purchase.services.js";
import HttpError from "../../Utils/httpError.js";

const purchaseTicketsController = async (
  request: AuthenticationRequest,
  response: Response,
  next: NextFunction
): Promise<Response | void> => {
  try {
    const { eventId } = request.params;
    const userId = request.user?.id;

    if (!eventId) {
      throw new HttpError(400, "Event ID is required");
    }

    if (!userId) {
      throw new HttpError(401, "Authentication is required");
    }

    const purchaseData = request.body as PurchaseTicketInput;

    const result = await initializeTicketPurchase({
      userId,
      eventId,
      ...purchaseData,
    });

    return response.status(201).json(result);
  } catch (error: unknown) {
    next(error);
  }
};

export { purchaseTicketsController };

/**
 * @module src/Services/purchase.services.ts
 * @description Business logic for ticket purchases.
 */

import {
  PaymentProvider,
  PaymentStatus,
  Prisma,
  type Event,
} from "@prisma/client";

import prisma from "../Config/prisma.js";
import type { InitializeTicketPurchaseInput } from "../Types/purchase.types.js";
import { generateOrderReference } from "../Utils/generateReference.js";
import { initializeOrderPayment } from "./payment.services.js";
import HttpError from "../Utils/httpError.js";

const ORDER_EXPIRY_MINUTES = 15;
const MAX_TRANSACTION_RETRIES = 3;

/**
 * @function validateEvent
 * @description checks if the event is valid for ticket purchase
 * @param {Event} event - the event object to validate
 * @throws {HttpError} if the event is archived, unpublished, or has already ended
 * @returns {void}
 */
const validateEvent = (event: Event): void => {
  if (event.isArchived || event.isPublished !== true) {
    throw new HttpError(400, "Event is not available for purchase");
  }

  if (event.endAt.getTime() <= Date.now()) {
    throw new HttpError(
      400,
      "Could not purchase tickets because the event has already ended"
    );
  }
};

/**
 * @function createPendingPurchase
 * @description creates a pending purchase transaction in the database, reserving tickets and creating an
 * order and payment record
 * @param {InitializeTicketPurchaseInput} input - the input data for the purchase, including userId, eventId,
 *  ticketTypeId, quantity, payerEmail
 * @returns {Promise<{ paymentId: string }>} the payment ID for the pending purchase
 * @throws {HttpError} if the event or ticket type is not found, if the ticket type does not belong to the
 * specified event, if the quantity is invalid, if there are not enough tickets available, or if a database
 * transaction error occurs
 */
const createPendingPurchase = async (
  input: InitializeTicketPurchaseInput
): Promise<{ paymentId: string }> => {
  const { userId, eventId, ticketTypeId, quantity } = input;

  for (let attempt = 1; attempt <= MAX_TRANSACTION_RETRIES; attempt += 1) {
    try {
      return await prisma.$transaction(
        async (transaction) => {
          // Re-read the event inside the transaction.
          const event = await transaction.event.findUnique({
            where: { id: eventId },
          });

          if (!event) {
            throw new HttpError(404, "Event not found");
          }

          validateEvent(event);

          const ticketType = await transaction.eventTicketType.findUnique({
            where: { id: ticketTypeId },
          });

          if (!ticketType) {
            throw new HttpError(404, "Ticket type not found");
          }

          if (ticketType.eventId !== event.id) {
            throw new HttpError(
              400,
              "Ticket type does not belong to the specified event"
            );
          }

          if (
            !Number.isSafeInteger(quantity) ||
            quantity < 1 ||
            quantity > 10
          ) {
            throw new HttpError(400, "Invalid ticket quantity");
          }

          if (!Number.isSafeInteger(ticketType.price) || ticketType.price < 0) {
            throw new HttpError(400, "Invalid ticket price");
          }

          const totalAmount = ticketType.price * quantity;

          if (!Number.isSafeInteger(totalAmount)) {
            throw new HttpError(400, "Purchase amount is too large");
          }

          /*
           * Atomically reserve inventory only if enough tickets remain.
           */
          const reservedCount = await transaction.$executeRaw`
            UPDATE "EventTicketType"
            SET "reserved" = "reserved" + ${quantity}
            WHERE "id" = ${ticketTypeId}
              AND "eventId" = ${eventId}
              AND "quantity" - "sold" - "reserved" >= ${quantity}
          `;

          if (reservedCount !== 1) {
            throw new HttpError(409, "Not enough tickets available");
          }

          const orderReference = generateOrderReference();

          const order = await transaction.order.create({
            data: {
              userId,
              organizerId: event.organizerId,
              eventId: event.id,
              orderReference,
              totalAmount,
              currency: "NGN",
              expiresAt: new Date(
                Date.now() + ORDER_EXPIRY_MINUTES * 60 * 1000
              ),
            },
          });

          await transaction.orderItem.create({
            data: {
              orderId: order.id,
              ticketTypeId: ticketType.id,
              quantity,
              unitPrice: ticketType.price,
              totalPrice: totalAmount,
            },
          });

          const payment = await transaction.payment.create({
            data: {
              orderId: order.id,
              provider: PaymentProvider.PAYSTACK,

              /*
               * Paystack will receive this same reference during
               * initialization. Persisting it now allows webhook lookup
               * even if the webhook arrives before initialization returns.
               */
              providerTxId: orderReference,

              amount: totalAmount,
              currency: order.currency,
              status: PaymentStatus.PENDING,
            },
          });

          return { paymentId: payment.id };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        }
      );
    } catch (error: unknown) {
      const isSerializationConflict =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034";

      if (isSerializationConflict && attempt < MAX_TRANSACTION_RETRIES) {
        continue;
      }

      if (isSerializationConflict) {
        throw new HttpError(
          409,
          "Your purchase could not be completed due to concurrent activity. Please try again."
        );
      }

      throw error;
    }
  }

  // Defensive fallback; the loop either returns or throws.
  throw new HttpError(500, "Unable to create ticket purchase");
};

/**
 * @function initializeTicketPurchase
 * @description initializes a ticket purchase by creating a pending purchase and initializing payment
 * with Paystack
 * @param {InitializeTicketPurchaseInput} input - the input data for the purchase, including userId,
 * eventId, ticketTypeId, quantity, payerEmail
 * @returns {Promise<{ result: { authorizationUrl: string; accessCode: string; reference: string };
 * success: boolean; message: string }>} the result of the payment initialization, success status, and
 * message
 * @throws {HttpError} if the event or ticket type is not found, if the ticket type does not belong to the
 * specified event, if the quantity is invalid, if there are not enough tickets available, or if a database
 * transaction error occurs
 */
const initializeTicketPurchase = async (
  input: InitializeTicketPurchaseInput
): Promise<{
  result: {
    authorizationUrl: string;
    accessCode: string;
    reference: string;
  };
  success: boolean;
  message: string;
}> => {
  const { userId, eventId, payerEmail } = input;

  if (!userId) {
    throw new HttpError(401, "Authentication is required");
  }

  if (!eventId) {
    throw new HttpError(400, "Event ID is required");
  }

  if (!payerEmail) {
    throw new HttpError(400, "Payer email is required");
  }

  const { paymentId } = await createPendingPurchase(input);

  /*
   * Keep the external Paystack request outside the database transaction.
   * Never hold a database transaction open while waiting for a network call.
   */
  const result = await initializeOrderPayment({
    paymentId,
    email: payerEmail,
  });

  return {
    result,
    success: true,
    message: "Payment initiated successfully. Proceed to the payment provider.",
  };
};

export { initializeTicketPurchase };

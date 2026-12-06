/**
 * @module src/Services/payment.services.ts
 * @description Business logic for payment initialization and webhook processing.
 */

import { OrderStatus, PaymentProvider, PaymentStatus } from "@prisma/client";

import prisma from "../Config/prisma.js";
import { initializePaystack } from "../Utils/paystack.js";
import HttpError from "../Utils/httpError.js";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { verifyPaystackTransaction } from "../Utils/paystack.js";

/**
 * @function initializeOrderPayment
 * @description Initializes a payment for an existing pending order.
 * @param {Object} params - The parameters for initializing the payment.
 * @param {string} params.paymentId - The ID of the payment to initialize.
 * @param {string} params.email - The email of the payer.
 * @returns {Promise<Object>} - A promise resolving to the payment initialization details.
 */
const initializeOrderPayment = async ({
  paymentId,
  email,
}: {
  paymentId: string;
  email: string;
}): Promise<{
  authorizationUrl: string;
  accessCode: string;
  reference: string;
}> => {
  if (!email.trim()) {
    throw new HttpError(400, "Payer email is required");
  }

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { order: true },
  });

  if (!payment) {
    throw new HttpError(404, "Payment not found");
  }

  if (payment.provider !== PaymentProvider.PAYSTACK) {
    throw new HttpError(400, "This payment is not configured for Paystack");
  }

  if (payment.status !== PaymentStatus.PENDING) {
    throw new HttpError(409, "This payment is no longer pending");
  }

  if (payment.order.status !== OrderStatus.PENDING) {
    throw new HttpError(409, "This order is no longer pending");
  }

  if (payment.order.expiresAt.getTime() <= Date.now()) {
    throw new HttpError(
      409,
      "This order has expired. Please start a new purchase."
    );
  }

  if (payment.currency !== "NGN" || payment.order.currency !== "NGN") {
    throw new HttpError(400, "This payment configuration only supports NGN");
  }

  /*
   * The order reference is the canonical reference used for Paystack.
   * New purchase records already store it in providerTxId.
   *
   * The fallback also supports older pending payment records created
   * before the purchase service was updated.
   */
  const reference = payment.order.orderReference;

  if (payment.providerTxId !== null && payment.providerTxId !== reference) {
    throw new HttpError(
      409,
      "Payment reference does not match the order reference"
    );
  }

  if (payment.providerTxId === null) {
    const referenceUpdate = await prisma.payment.updateMany({
      where: {
        id: payment.id,
        status: PaymentStatus.PENDING,
        providerTxId: null,
      },
      data: {
        providerTxId: reference,
      },
    });

    if (referenceUpdate.count !== 1) {
      const latestPayment = await prisma.payment.findUnique({
        where: { id: payment.id },
      });

      if (latestPayment?.providerTxId !== reference) {
        throw new HttpError(
          409,
          "Unable to establish a consistent payment reference"
        );
      }
    }
  }

  const amountInKobo = payment.amount * 100;

  if (
    !Number.isSafeInteger(payment.amount) ||
    payment.amount <= 0 ||
    !Number.isSafeInteger(amountInKobo)
  ) {
    throw new HttpError(400, "Invalid payment amount");
  }

  /*
   * A network error or timeout may happen after Paystack has created
   * the transaction. Keep the payment pending until its actual status
   * can be established.
   */
  const paystack = await initializePaystack({
    email,
    amount: amountInKobo,
    reference,
    currency: payment.currency,
  });

  if (paystack.reference !== reference) {
    throw new HttpError(
      502,
      "Payment provider returned an unexpected payment reference"
    );
  }

  return paystack;
};

/**
 * @function handlePaystackWebhook
 * @description Processes a Paystack webhook payload to fulfill an order.
 * @param {unknown} payload - The webhook payload from Paystack.
 * @returns {Promise<void>} - A promise that resolves when the webhook is processed.
 */
const handlePaystackWebhook = async (payload: unknown): Promise<void> => {
  if (typeof payload !== "object" || payload === null) {
    throw new HttpError(400, "Invalid webhook payload");
  }

  if (!("event" in payload) || typeof payload.event !== "string") {
    throw new HttpError(400, "Invalid webhook event");
  }

  // Other Paystack events do not issue tickets.
  if (payload.event !== "charge.success") {
    return;
  }

  if (
    !("data" in payload) ||
    typeof payload.data !== "object" ||
    payload.data === null ||
    !("reference" in payload.data) ||
    typeof payload.data.reference !== "string" ||
    !payload.data.reference.trim()
  ) {
    throw new HttpError(400, "Invalid payment reference");
  }

  const reference = payload.data.reference;

  // Verify the transaction directly with Paystack.
  const verified = await verifyPaystackTransaction(reference);

  if (verified.reference !== reference || verified.status !== "success") {
    throw new HttpError(409, "Paystack transaction is not successful");
  }

  const payment = await prisma.payment.findUnique({
    where: { providerTxId: reference },
    include: {
      order: {
        include: {
          orderItems: true,
          ticketsMaster: true,
        },
      },
    },
  });

  if (!payment) {
    throw new HttpError(404, "Payment reference not found");
  }

  if (payment.provider !== PaymentProvider.PAYSTACK) {
    throw new HttpError(400, "Payment provider does not match");
  }

  const expectedAmountInKobo = payment.amount * 100;

  if (
    !Number.isSafeInteger(expectedAmountInKobo) ||
    verified.amount !== expectedAmountInKobo ||
    verified.currency !== payment.currency ||
    payment.currency !== "NGN" ||
    payment.order.currency !== verified.currency
  ) {
    throw new HttpError(409, "Payment amount or currency does not match");
  }

  // Idempotency: never issue a second set of tickets for a fulfilled order.
  if (
    payment.status === PaymentStatus.SUCCESS &&
    payment.order.status === OrderStatus.PAID &&
    payment.order.ticketsMaster
  ) {
    return;
  }

  if (
    payment.status !== PaymentStatus.PENDING ||
    payment.order.status !== OrderStatus.PENDING
  ) {
    throw new HttpError(409, "Payment or order is no longer pending");
  }

  if (payment.order.orderItems.length === 0) {
    throw new HttpError(409, "Order has no items to fulfill");
  }

  try {
    await prisma.$transaction(
      async (transaction) => {
        // Recheck state inside the transaction to protect against
        // concurrent deliveries of the same webhook.
        const currentPayment = await transaction.payment.findUnique({
          where: { id: payment.id },
          include: {
            order: {
              include: {
                orderItems: true,
                ticketsMaster: true,
              },
            },
          },
        });

        if (!currentPayment) {
          throw new HttpError(404, "Payment not found");
        }

        if (
          currentPayment.status === PaymentStatus.SUCCESS &&
          currentPayment.order.status === OrderStatus.PAID &&
          currentPayment.order.ticketsMaster
        ) {
          return;
        }

        if (
          currentPayment.status !== PaymentStatus.PENDING ||
          currentPayment.order.status !== OrderStatus.PENDING
        ) {
          throw new HttpError(409, "Payment or order is no longer pending");
        }

        // Confirm that the reserved inventory still exists, then convert
        // it from reserved to sold. A failed update aborts the transaction.
        for (const item of currentPayment.order.orderItems) {
          const updatedCount = await transaction.$executeRaw`
            UPDATE "EventTicketType"
            SET
              "reserved" = "reserved" - ${item.quantity},
              "sold" = "sold" + ${item.quantity}
            WHERE "id" = ${item.ticketTypeId}
              AND "reserved" >= ${item.quantity}
              AND "sold" + ${item.quantity} <= "quantity"
          `;

          if (updatedCount !== 1) {
            throw new HttpError(
              409,
              "Reserved ticket inventory is no longer available"
            );
          }
        }

        // One master ticket per order; one master item per order item;
        // one individual ticket per purchased ticket.
        await transaction.ticketMaster.create({
          data: {
            orderId: currentPayment.orderId,
            code: randomUUID(),
            items: {
              create: currentPayment.order.orderItems.map((item) => ({
                orderItemId: item.id,
                tickets: {
                  create: Array.from({ length: item.quantity }, () => ({
                    code: randomUUID(),
                  })),
                },
              })),
            },
          },
        });

        const paymentUpdate = await transaction.payment.updateMany({
          where: {
            id: currentPayment.id,
            status: PaymentStatus.PENDING,
          },
          data: {
            status: PaymentStatus.SUCCESS,
            paidAt: new Date(),
          },
        });

        if (paymentUpdate.count !== 1) {
          throw new HttpError(409, "Payment was already processed");
        }

        const orderUpdate = await transaction.order.updateMany({
          where: {
            id: currentPayment.orderId,
            status: OrderStatus.PENDING,
          },
          data: {
            status: OrderStatus.PAID,
          },
        });

        if (orderUpdate.count !== 1) {
          throw new HttpError(409, "Order was already processed");
        }
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error: unknown) {
    // Concurrent transactions can conflict. Let the webhook fail so
    // Paystack can retry; the next delivery will detect completed work.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      throw new HttpError(
        409,
        "Payment processing conflicted with another transaction; retry the webhook"
      );
    }

    throw error;
  }
};

export { initializeOrderPayment, handlePaystackWebhook };

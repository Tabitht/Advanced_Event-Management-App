import {
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  Prisma,
} from "@prisma/client";

import type IPaymentIntegration from "../Interfaces/Integrations/payment.integration.interface.js";
import type IPaymentRepository from "../Interfaces/Repositories/payment.repository.interface.js";
import type IPaymentService from "../Interfaces/Services/payment.service.interface.js";
import HttpError from "../Utils/httpError.js";
import logger from "../Config/logger.js";

const isSerializationConflict = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2034";

class PaymentService implements IPaymentService {
  constructor(
    private readonly integration: IPaymentIntegration,
    private readonly repository: IPaymentRepository
  ) {}

  private async confirmPaymentReference(
    reference: string,
    userId?: string
  ): Promise<void> {
    const verified = await this.integration.verify(reference);

    if (verified.reference !== reference || verified.status !== "success") {
      throw new HttpError(
        409,
        "Payment provider transaction is not successful"
      );
    }

    const payment = await this.repository.findByProviderTxId(reference);

    if (!payment) {
      throw new HttpError(404, "Payment reference not found");
    }

    if (userId && payment.order.userId !== userId) {
      throw new HttpError(403, "You cannot reconcile this payment");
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

    try {
      await this.repository.transaction(async (repository) => {
        const currentPayment = await repository.findForConfirmation(payment.id);

        if (!currentPayment) {
          throw new HttpError(404, "Payment not found");
        }

        if (
          currentPayment.status === PaymentStatus.SUCCESS &&
          currentPayment.order.status === OrderStatus.PAID
        ) {
          await repository.upsertFulfillment(currentPayment.orderId);

          logger.info(
            {
              event: "payment.confirmation_duplicate",
              paymentId: currentPayment.id,
              orderId: currentPayment.orderId,
              reference,
            },
            "Duplicate successful payment confirmation detected."
          );

          return;
        }

        if (
          currentPayment.status !== PaymentStatus.PENDING ||
          currentPayment.order.status !== OrderStatus.PENDING
        ) {
          throw new HttpError(409, "Payment or order is no longer pending");
        }

        if (currentPayment.order.expiresAt.getTime() <= Date.now()) {
          throw new HttpError(409, "Order has expired");
        }

        if (currentPayment.order.orderItems.length === 0) {
          throw new HttpError(409, "Order has no items to fulfill");
        }

        for (const item of currentPayment.order.orderItems) {
          const converted = await repository.convertReservation(
            item.ticketTypeId,
            item.quantity
          );

          if (!converted) {
            throw new HttpError(
              409,
              "Reserved ticket inventory is no longer available"
            );
          }
        }

        await repository.createFulfillment(currentPayment.orderId);

        const paymentMarked = await repository.markPaymentSuccess(
          currentPayment.id
        );

        if (!paymentMarked) {
          throw new HttpError(409, "Payment was already processed");
        }

        const orderMarked = await repository.markOrderPaid(
          currentPayment.orderId
        );

        if (!orderMarked) {
          throw new HttpError(409, "Order was already processed");
        }

        logger.info(
          {
            event: "payment.confirmed",
            paymentId: currentPayment.id,
            orderId: currentPayment.orderId,
            reference,
          },
          "Payment confirmed and ticket fulfillment queued."
        );
      });
    } catch (error: unknown) {
      if (isSerializationConflict(error)) {
        throw new HttpError(
          409,
          "Payment processing conflicted with another transaction"
        );
      }

      throw error;
    }
  }

  async initializeOrderPayment({
    paymentId,
    email,
  }: {
    paymentId: string;
    email: string;
  }): Promise<{
    authorizationUrl: string;
    accessCode: string;
    reference: string;
  }> {
    if (!email.trim()) {
      throw new HttpError(400, "Payer email is required");
    }

    const payment = await this.repository.findByIdWithOrder(paymentId);

    if (!payment) {
      throw new HttpError(404, "Payment not found");
    }

    if (payment.provider !== PaymentProvider.PAYSTACK) {
      throw new HttpError(400, "Payment is not configured for Paystack");
    }

    if (payment.status !== PaymentStatus.PENDING) {
      throw new HttpError(409, "Payment is no longer pending");
    }

    if (payment.order.status !== OrderStatus.PENDING) {
      throw new HttpError(409, "Order is no longer pending");
    }

    if (payment.order.expiresAt.getTime() <= Date.now()) {
      throw new HttpError(409, "Order has expired");
    }

    if (payment.currency !== "NGN" || payment.order.currency !== "NGN") {
      throw new HttpError(400, "Only NGN payments are supported");
    }

    const reference = payment.order.orderReference;

    if (payment.providerTxId !== null && payment.providerTxId !== reference) {
      throw new HttpError(409, "Payment reference does not match the order");
    }

    if (payment.providerTxId === null) {
      const updated = await this.repository.setProviderTxId(
        payment.id,
        reference
      );

      if (!updated) {
        const currentReference = await this.repository.getProviderTxId(
          payment.id
        );

        if (currentReference !== reference) {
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

    const initialized = await this.integration.initialize({
      email,
      amount: amountInKobo,
      reference,
      currency: payment.currency,
    });

    if (initialized.reference !== reference) {
      throw new HttpError(
        502,
        "Payment provider returned an unexpected reference"
      );
    }

    logger.info(
      {
        event: "payment.initialized",
        paymentId,
        orderId: payment.orderId,
        reference,
      },
      "Payment provider initialization completed."
    );

    return initialized;
  }

  async handlePaystackWebhook(payload: unknown): Promise<void> {
    if (typeof payload !== "object" || payload === null) {
      throw new HttpError(400, "Invalid webhook payload");
    }

    if (!("event" in payload) || typeof payload.event !== "string") {
      throw new HttpError(400, "Invalid webhook event");
    }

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

    await this.confirmPaymentReference(payload.data.reference, undefined);
  }

  async reconcilePayment(reference: string, userId: string): Promise<void> {
    if (!reference.trim()) {
      throw new HttpError(400, "Payment reference is required");
    }

    await this.confirmPaymentReference(reference, userId);
  }

  verifyWebhookSignature(body: Buffer, signature: string): boolean {
    return this.integration.verifyWebhookSignature(body, signature);
  }
}

export default PaymentService;

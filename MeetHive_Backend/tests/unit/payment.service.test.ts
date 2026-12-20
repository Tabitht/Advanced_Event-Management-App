import { describe, expect, it, vi } from "vitest";
import {
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  type Event,
  type Order,
  type Payment,
} from "@prisma/client";

import PaymentService from "../../src/Services/payment.services.js";
import type IPaymentIntegration from "../../src/Interfaces/Integrations/payment.integration.interface.js";
import type IPaymentRepository from "../../src/Interfaces/Repositories/payment.repository.interface.js";

class TestPaymentIntegration implements IPaymentIntegration {
  initialize = vi.fn<IPaymentIntegration["initialize"]>();
  verify = vi.fn<IPaymentIntegration["verify"]>();
  verifyWebhookSignature =
    vi.fn<IPaymentIntegration["verifyWebhookSignature"]>();
}

class TestPaymentRepository implements IPaymentRepository {
  transaction = vi.fn<IPaymentRepository["transaction"]>();
  findByIdWithOrder = vi.fn<IPaymentRepository["findByIdWithOrder"]>();
  findByProviderTxId = vi.fn<IPaymentRepository["findByProviderTxId"]>();
  setProviderTxId = vi.fn<IPaymentRepository["setProviderTxId"]>();
  getProviderTxId = vi.fn<IPaymentRepository["getProviderTxId"]>();
  findForConfirmation = vi.fn<IPaymentRepository["findForConfirmation"]>();
  convertReservation = vi.fn<IPaymentRepository["convertReservation"]>();
  upsertFulfillment = vi.fn<IPaymentRepository["upsertFulfillment"]>();
  createFulfillment = vi.fn<IPaymentRepository["createFulfillment"]>();
  markPaymentSuccess = vi.fn<IPaymentRepository["markPaymentSuccess"]>();
  markOrderPaid = vi.fn<IPaymentRepository["markOrderPaid"]>();
}

const createOrder = (): Order => ({
  id: "order-1",
  userId: "user-1",
  organizerId: "organizer-1",
  eventId: "event-1",
  orderReference: "MH-ORDER-1",
  status: OrderStatus.PENDING,
  totalAmount: 2500,
  currency: "NGN",
  expiresAt: new Date("2099-01-01T00:15:00.000Z"),
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
});

const createPayment = (): Payment => ({
  id: "payment-1",
  orderId: "order-1",
  provider: PaymentProvider.PAYSTACK,
  providerTxId: "MH-ORDER-1",
  amount: 2500,
  currency: "NGN",
  status: PaymentStatus.PENDING,
  paidAt: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
});

describe("PaymentService", () => {
  it("confirms a verified payment once and queues fulfillment", async () => {
    const integration = new TestPaymentIntegration();
    const repository = new TestPaymentRepository();
    const order = createOrder();
    const payment = createPayment();

    integration.verify.mockResolvedValue({
      status: "success",
      reference: "MH-ORDER-1",
      amount: 250000,
      currency: "NGN",
    });
    repository.findByProviderTxId.mockResolvedValue({
      ...payment,
      order: {
        ...order,
        orderItems: [
          {
            id: "item-1",
            orderId: "order-1",
            ticketTypeId: "ticket-type-1",
            quantity: 1,
            unitPrice: 2500,
            totalPrice: 2500,
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
          },
        ],
        ticketsMaster: null,
      },
    });
    repository.findForConfirmation.mockResolvedValue({
      ...payment,
      order: {
        ...order,
        orderItems: [
          {
            id: "item-1",
            orderId: "order-1",
            ticketTypeId: "ticket-type-1",
            quantity: 1,
            unitPrice: 2500,
            totalPrice: 2500,
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
          },
        ],
        ticketsMaster: null,
      },
    });
    repository.convertReservation.mockResolvedValue(true);
    repository.createFulfillment.mockResolvedValue();
    repository.markPaymentSuccess.mockResolvedValue(true);
    repository.markOrderPaid.mockResolvedValue(true);
    repository.transaction.mockImplementation(async (callback) =>
      callback(repository)
    );

    const service = new PaymentService(integration, repository);

    await service.handlePaystackWebhook({
      event: "charge.success",
      data: { reference: "MH-ORDER-1" },
    });

    expect(repository.markPaymentSuccess).toHaveBeenCalledWith("payment-1");
    expect(repository.markOrderPaid).toHaveBeenCalledWith("order-1");
    expect(repository.createFulfillment).toHaveBeenCalledWith("order-1");
  });

  it("rejects an amount mismatch", async () => {
    const integration = new TestPaymentIntegration();
    const repository = new TestPaymentRepository();
    const order = createOrder();
    const payment = createPayment();

    integration.verify.mockResolvedValue({
      status: "success",
      reference: "MH-ORDER-1",
      amount: 1,
      currency: "NGN",
    });
    repository.findByProviderTxId.mockResolvedValue({
      ...payment,
      order: {
        ...order,
        orderItems: [],
        ticketsMaster: null,
      },
    });

    const service = new PaymentService(integration, repository);

    await expect(
      service.handlePaystackWebhook({
        event: "charge.success",
        data: { reference: "MH-ORDER-1" },
      })
    ).rejects.toMatchObject({ status: 409 });

    expect(repository.transaction).not.toHaveBeenCalled();
  });
});

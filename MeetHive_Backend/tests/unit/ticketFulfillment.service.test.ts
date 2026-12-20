import { describe, expect, it, vi } from "vitest";

import TicketFulfillmentService from "../../src/Services/ticketFulfillment.service.js";
import type ITicketFulfillmentRepository from "../../src/Interfaces/Repositories/ticketFulfillment.repository.interface.js";

class TestFulfillmentRepository implements ITicketFulfillmentRepository {
  transaction = vi.fn<ITicketFulfillmentRepository["transaction"]>();
  claimAvailable = vi.fn<ITicketFulfillmentRepository["claimAvailable"]>();
  findClaimedFulfillment =
    vi.fn<ITicketFulfillmentRepository["findClaimedFulfillment"]>();
  createTicketMaster =
    vi.fn<ITicketFulfillmentRepository["createTicketMaster"]>();
  markCompleted = vi.fn<ITicketFulfillmentRepository["markCompleted"]>();
  markFailed = vi.fn<ITicketFulfillmentRepository["markFailed"]>();
}

describe("TicketFulfillmentService", () => {
  it("creates the exact purchased ticket quantity", async () => {
    const repository = new TestFulfillmentRepository();

    repository.claimAvailable.mockResolvedValue({
      id: "fulfillment-1",
      orderId: "order-1",
      status: "PROCESSING",
      attempts: 0,
      maxAttempts: 5,
      availableAt: new Date("2026-01-01T00:00:00.000Z"),
      lockedAt: new Date("2026-01-01T00:00:00.000Z"),
      lockToken: "lock-1",
      completedAt: null,
      lastError: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    });
    repository.findClaimedFulfillment.mockResolvedValue({
      id: "fulfillment-1",
      orderId: "order-1",
      status: "PROCESSING",
      attempts: 0,
      maxAttempts: 5,
      availableAt: new Date("2026-01-01T00:00:00.000Z"),
      lockedAt: new Date("2026-01-01T00:00:00.000Z"),
      lockToken: "lock-1",
      completedAt: null,
      lastError: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      order: {
        id: "order-1",
        userId: "user-1",
        organizerId: "organizer-1",
        eventId: "event-1",
        orderReference: "MH-ORDER-1",
        status: "PAID",
        totalAmount: 5000,
        currency: "NGN",
        expiresAt: new Date("2099-01-01T00:15:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
        orderItems: [
          {
            id: "item-1",
            orderId: "order-1",
            ticketTypeId: "ticket-type-1",
            quantity: 2,
            unitPrice: 2500,
            totalPrice: 5000,
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
          },
        ],
        ticketsMaster: null,
      },
    });
    repository.createTicketMaster.mockResolvedValue();
    repository.markCompleted.mockResolvedValue(true);
    repository.transaction.mockImplementation(async (callback) =>
      callback(repository)
    );

    const service = new TicketFulfillmentService(repository);
    await service.processOne();

    expect(repository.createTicketMaster).toHaveBeenCalledWith(
      "order-1",
      expect.any(String),
      [
        {
          orderItemId: "item-1",
          ticketCodes: expect.any(Array),
        },
      ]
    );
    const items = repository.createTicketMaster.mock.calls[0]?.[2];
    expect(items?.[0]?.ticketCodes).toHaveLength(2);
  });
});

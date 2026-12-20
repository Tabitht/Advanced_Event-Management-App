import { describe, expect, it, vi } from "vitest";
import type { Event, EventTicketType, Order } from "@prisma/client";

import OrderService from "../../src/Services/order.service.js";
import type IOrderRepository from "../../src/Interfaces/Repositories/order.repository.interface.js";

class TestOrderRepository implements IOrderRepository {
  transaction = vi.fn<IOrderRepository["transaction"]>();
  findEventById = vi.fn<IOrderRepository["findEventById"]>();
  findTicketTypeById = vi.fn<IOrderRepository["findTicketTypeById"]>();
  reserveInventory = vi.fn<IOrderRepository["reserveInventory"]>();
  createOrder = vi.fn<IOrderRepository["createOrder"]>();
  createPayment = vi.fn<IOrderRepository["createPayment"]>();
  findById = vi.fn<IOrderRepository["findById"]>();
  findByUserId = vi.fn<IOrderRepository["findByUserId"]>();
  findExpiredPending = vi.fn<IOrderRepository["findExpiredPending"]>();
  markExpired = vi.fn<IOrderRepository["markExpired"]>();
  releaseReservation = vi.fn<IOrderRepository["releaseReservation"]>();
}

const createEvent = (): Event => ({
  id: "event-1",
  organizerId: "organizer-1",
  title: "Production Event",
  description: null,
  category: null,
  startAt: new Date("2099-01-01T00:00:00.000Z"),
  endAt: new Date("2099-01-01T02:00:00.000Z"),
  location: "Lagos",
  capacity: 100,
  isPublished: true,
  isArchived: false,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
});

const createTicketType = (): EventTicketType => ({
  id: "ticket-type-1",
  eventId: "event-1",
  name: "Regular",
  description: null,
  price: 2500,
  quantity: 100,
  sold: 0,
  reserved: 0,
  saleStartsAt: null,
  saleEndsAt: null,
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
});

const createOrder = (): Order => ({
  id: "order-1",
  userId: "user-1",
  organizerId: "organizer-1",
  eventId: "event-1",
  orderReference: "MH-ORDER-1",
  status: "PENDING",
  totalAmount: 5000,
  currency: "NGN",
  expiresAt: new Date("2099-01-01T00:15:00.000Z"),
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
});

describe("OrderService", () => {
  it("calculates authoritative totals and reserves inventory", async () => {
    const repository = new TestOrderRepository();

    repository.findEventById.mockResolvedValue(createEvent());
    repository.findTicketTypeById.mockResolvedValue(createTicketType());
    repository.reserveInventory.mockResolvedValue(true);
    repository.createOrder.mockResolvedValue(createOrder());
    repository.createPayment.mockResolvedValue({ id: "payment-1" });
    repository.transaction.mockImplementation(async (callback) =>
      callback(repository)
    );

    const service = new OrderService(repository);
    const result = await service.create({
      userId: "user-1",
      eventId: "event-1",
      items: [{ ticketTypeId: "ticket-type-1", quantity: 2 }],
    });

    expect(result.totalAmount).toBe(5000);
    expect(repository.reserveInventory).toHaveBeenCalledWith(
      "ticket-type-1",
      2
    );
    expect(repository.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        totalAmount: 5000,
        items: [
          {
            ticketTypeId: "ticket-type-1",
            quantity: 2,
            unitPrice: 2500,
            totalPrice: 5000,
          },
        ],
      })
    );
  });

  it("rejects duplicate ticket-type quantities above the per-order limit", async () => {
    const repository = new TestOrderRepository();
    const service = new OrderService(repository);

    await expect(
      service.create({
        userId: "user-1",
        eventId: "event-1",
        items: [
          { ticketTypeId: "ticket-type-1", quantity: 6 },
          { ticketTypeId: "ticket-type-1", quantity: 5 },
        ],
      })
    ).rejects.toMatchObject({ status: 400 });

    expect(repository.transaction).not.toHaveBeenCalled();
  });
});

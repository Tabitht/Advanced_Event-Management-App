import type { Prisma, Order, Event, EventTicketType } from "@prisma/client";

interface IOrderRepository {
  transaction<T>(
    callback: (repository: IOrderRepository) => Promise<T>
  ): Promise<T>;

  findEventById(eventId: string): Promise<Event | null>;

  findTicketTypeById(ticketTypeId: string): Promise<EventTicketType | null>;

  reserveInventory(ticketTypeId: string, quantity: number): Promise<boolean>;

  createOrder(data: {
    userId: string;
    organizerId: string;
    eventId: string;
    orderReference: string;
    totalAmount: number;
    currency: string;
    expiresAt: Date;
    items: Array<{
      ticketTypeId: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
    }>;
  }): Promise<Order>;

  createPayment(data: {
    orderId: string;
    reference: string;
    amount: number;
    currency: string;
  }): Promise<{ id: string }>;

  findById(orderId: string): Promise<Order | null>;
  findByUserId(userId: string): Promise<Order[]>;

  findExpiredPending(now: Date): Promise<
    Prisma.OrderGetPayload<{
      include: { orderItems: true };
    }>[]
  >;

  markExpired(orderId: string, now: Date): Promise<boolean>;

  releaseReservation(ticketTypeId: string, quantity: number): Promise<boolean>;
}

export default IOrderRepository;

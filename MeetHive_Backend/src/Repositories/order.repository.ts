import {
  PaymentProvider,
  PaymentStatus,
  Prisma,
  type PrismaClient,
} from "@prisma/client";

import type IOrderRepository from "../Interfaces/Repositories/order.repository.interface.js";

class OrderRepository implements IOrderRepository {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly transactionClient?: Prisma.TransactionClient
  ) {}

  private get db(): PrismaClient | Prisma.TransactionClient {
    return this.transactionClient ?? this.prisma;
  }

  async transaction<T>(
    callback: (repository: IOrderRepository) => Promise<T>
  ): Promise<T> {
    if (this.transactionClient) {
      return callback(this);
    }

    return this.prisma.$transaction(
      async (transactionClient) => {
        const repository = new OrderRepository(this.prisma, transactionClient);
        return callback(repository);
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  }

  async findEventById(eventId: string) {
    return this.db.event.findUnique({ where: { id: eventId } });
  }

  async findTicketTypeById(ticketTypeId: string) {
    return this.db.eventTicketType.findUnique({
      where: { id: ticketTypeId },
    });
  }

  async reserveInventory(
    ticketTypeId: string,
    quantity: number
  ): Promise<boolean> {
    const updated = await this.db.$executeRaw`
      UPDATE "EventTicketType"
      SET "reserved" = "reserved" + ${quantity}
      WHERE "id" = ${ticketTypeId}
        AND "isActive" = true
        AND "quantity" - "sold" - "reserved" >= ${quantity}
    `;

    return updated === 1;
  }

  async createOrder(data: {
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
  }) {
    return this.db.order.create({
      data: {
        userId: data.userId,
        organizerId: data.organizerId,
        eventId: data.eventId,
        orderReference: data.orderReference,
        totalAmount: data.totalAmount,
        currency: data.currency,
        expiresAt: data.expiresAt,
        orderItems: {
          create: data.items,
        },
      },
    });
  }

  async createPayment(data: {
    orderId: string;
    reference: string;
    amount: number;
    currency: string;
  }) {
    return this.db.payment.create({
      data: {
        orderId: data.orderId,
        provider: PaymentProvider.PAYSTACK,
        providerTxId: data.reference,
        amount: data.amount,
        currency: data.currency,
        status: PaymentStatus.PENDING,
      },
      select: { id: true },
    });
  }

  async findById(orderId: string) {
    return this.db.order.findUnique({
      where: { id: orderId },
      include: {
        orderItems: true,
        payments: true,
        ticketsMaster: true,
      },
    });
  }

  async findByUserId(userId: string) {
    return this.db.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        orderItems: true,
        payments: true,
        ticketsMaster: true,
      },
    });
  }

  async findExpiredPending(now: Date) {
    return this.db.order.findMany({
      where: {
        status: "PENDING",
        expiresAt: { lte: now },
      },
      include: { orderItems: true },
    });
  }

  async markExpired(orderId: string, now: Date): Promise<boolean> {
    const updated = await this.db.order.updateMany({
      where: {
        id: orderId,
        status: "PENDING",
        expiresAt: { lte: now },
      },
      data: { status: "EXPIRED" },
    });

    return updated.count === 1;
  }

  async releaseReservation(
    ticketTypeId: string,
    quantity: number
  ): Promise<boolean> {
    const updated = await this.db.$executeRaw`
      UPDATE "EventTicketType"
      SET "reserved" = "reserved" - ${quantity}
      WHERE "id" = ${ticketTypeId}
        AND "reserved" >= ${quantity}
    `;

    return updated === 1;
  }
}

export default OrderRepository;

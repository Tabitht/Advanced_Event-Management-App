import { Prisma, type PrismaClient } from "@prisma/client";
import { PaymentStatus, OrderStatus } from "@prisma/client";

import type IPaymentRepository from "../Interfaces/Repositories/payment.repository.interface.js";

class PaymentRepository implements IPaymentRepository {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly transactionClient?: Prisma.TransactionClient
  ) {}

  private get db(): PrismaClient | Prisma.TransactionClient {
    return this.transactionClient ?? this.prisma;
  }

  async transaction<T>(
    callback: (repository: IPaymentRepository) => Promise<T>
  ): Promise<T> {
    if (this.transactionClient) {
      return callback(this);
    }

    return this.prisma.$transaction(
      async (transactionClient) => {
        const repository = new PaymentRepository(
          this.prisma,
          transactionClient
        );
        return callback(repository);
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  }

  async findByIdWithOrder(paymentId: string) {
    return this.db.payment.findUnique({
      where: { id: paymentId },
      include: { order: true },
    });
  }

  async findByProviderTxId(reference: string) {
    return this.db.payment.findUnique({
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
  }

  async setProviderTxId(
    paymentId: string,
    reference: string
  ): Promise<boolean> {
    const updated = await this.db.payment.updateMany({
      where: {
        id: paymentId,
        status: PaymentStatus.PENDING,
        providerTxId: null,
      },
      data: { providerTxId: reference },
    });

    return updated.count === 1;
  }

  async getProviderTxId(paymentId: string): Promise<string | null> {
    const payment = await this.db.payment.findUnique({
      where: { id: paymentId },
      select: { providerTxId: true },
    });

    return payment?.providerTxId ?? null;
  }

  async findForConfirmation(paymentId: string) {
    return this.db.payment.findUnique({
      where: { id: paymentId },
      include: {
        order: {
          include: {
            orderItems: true,
            ticketsMaster: true,
          },
        },
      },
    });
  }

  async convertReservation(
    ticketTypeId: string,
    quantity: number
  ): Promise<boolean> {
    const updated = await this.db.$executeRaw`
      UPDATE "EventTicketType"
      SET
        "reserved" = "reserved" - ${quantity},
        "sold" = "sold" + ${quantity}
      WHERE "id" = ${ticketTypeId}
        AND "reserved" >= ${quantity}
        AND "sold" + ${quantity} <= "quantity"
    `;

    return updated === 1;
  }

  async upsertFulfillment(orderId: string): Promise<void> {
    await this.db.ticketFulfillment.upsert({
      where: { orderId },
      create: { orderId },
      update: {},
    });
  }

  async createFulfillment(orderId: string): Promise<void> {
    await this.db.ticketFulfillment.create({
      data: { orderId },
    });
  }

  async markPaymentSuccess(paymentId: string): Promise<boolean> {
    const updated = await this.db.payment.updateMany({
      where: {
        id: paymentId,
        status: PaymentStatus.PENDING,
      },
      data: {
        status: PaymentStatus.SUCCESS,
        paidAt: new Date(),
      },
    });

    return updated.count === 1;
  }

  async markOrderPaid(orderId: string): Promise<boolean> {
    const updated = await this.db.order.updateMany({
      where: {
        id: orderId,
        status: OrderStatus.PENDING,
      },
      data: { status: OrderStatus.PAID },
    });

    return updated.count === 1;
  }
}

export default PaymentRepository;

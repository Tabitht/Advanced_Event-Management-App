import {
  Prisma,
  TicketFulfillmentStatus,
  type PrismaClient,
} from "@prisma/client";

import type ITicketFulfillmentRepository from "../Interfaces/Repositories/ticketFulfillment.repository.interface.js";

class TicketFulfillmentRepository implements ITicketFulfillmentRepository {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly transactionClient?: Prisma.TransactionClient
  ) {}

  private get db(): PrismaClient | Prisma.TransactionClient {
    return this.transactionClient ?? this.prisma;
  }

  async transaction<T>(
    callback: (repository: ITicketFulfillmentRepository) => Promise<T>
  ): Promise<T> {
    if (this.transactionClient) {
      return callback(this);
    }

    return this.prisma.$transaction(
      async (transactionClient) => {
        const repository = new TicketFulfillmentRepository(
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

  async claimAvailable(lockToken: string, now: Date, staleBefore: Date) {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.ticketFulfillment.updateMany({
        where: {
          status: TicketFulfillmentStatus.PROCESSING,
          lockedAt: { lt: staleBefore },
        },
        data: {
          status: TicketFulfillmentStatus.PENDING,
          lockedAt: null,
          lockToken: null,
          availableAt: now,
        },
      });

      const fulfillment = await transaction.ticketFulfillment.findFirst({
        where: {
          status: TicketFulfillmentStatus.PENDING,
          availableAt: { lte: now },
          lockedAt: null,
          lockToken: null,
        },
        orderBy: { availableAt: "asc" },
      });

      if (!fulfillment) {
        return null;
      }

      const claimed = await transaction.ticketFulfillment.updateMany({
        where: {
          id: fulfillment.id,
          status: TicketFulfillmentStatus.PENDING,
          lockedAt: null,
          lockToken: null,
        },
        data: {
          status: TicketFulfillmentStatus.PROCESSING,
          lockedAt: now,
          lockToken,
        },
      });

      if (claimed.count !== 1) {
        return null;
      }

      return transaction.ticketFulfillment.findUnique({
        where: { id: fulfillment.id },
      });
    });
  }

  async findClaimedFulfillment(fulfillmentId: string, lockToken: string) {
    return this.db.ticketFulfillment.findFirst({
      where: {
        id: fulfillmentId,
        status: TicketFulfillmentStatus.PROCESSING,
        lockToken,
      },
      include: {
        order: {
          include: {
            orderItems: true,
            ticketsMaster: {
              include: {
                items: {
                  include: { tickets: true },
                },
              },
            },
          },
        },
      },
    });
  }

  async createTicketMaster(
    orderId: string,
    masterCode: string,
    items: Array<{ orderItemId: string; ticketCodes: string[] }>
  ): Promise<void> {
    await this.db.ticketMaster.create({
      data: {
        orderId,
        code: masterCode,
        items: {
          create: items.map((item) => ({
            orderItemId: item.orderItemId,
            tickets: {
              create: item.ticketCodes.map((code) => ({ code })),
            },
          })),
        },
      },
    });
  }

  async markCompleted(
    fulfillmentId: string,
    lockToken: string
  ): Promise<boolean> {
    const completed = await this.db.ticketFulfillment.updateMany({
      where: {
        id: fulfillmentId,
        status: TicketFulfillmentStatus.PROCESSING,
        lockToken,
      },
      data: {
        status: TicketFulfillmentStatus.COMPLETED,
        completedAt: new Date(),
        lockedAt: null,
        lockToken: null,
      },
    });

    return completed.count === 1;
  }

  async markFailed(
    fulfillmentId: string,
    lockToken: string,
    attempts: number,
    status: "PENDING" | "FAILED",
    availableAt: Date,
    lastError: string
  ): Promise<boolean> {
    const updated = await this.db.ticketFulfillment.updateMany({
      where: {
        id: fulfillmentId,
        status: TicketFulfillmentStatus.PROCESSING,
        lockToken,
      },
      data: {
        status:
          status === "PENDING"
            ? TicketFulfillmentStatus.PENDING
            : TicketFulfillmentStatus.FAILED,
        attempts,
        availableAt,
        lastError,
        lockedAt: null,
        lockToken: null,
      },
    });

    return updated.count === 1;
  }
}

export default TicketFulfillmentRepository;

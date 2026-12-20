import type { Prisma, PrismaClient } from "@prisma/client";
import { OutboxEmailStatus } from "@prisma/client";

import type IEmailOutboxRepository from "../Interfaces/Repositories/email.repository.interface.js";

class EmailOutboxRepository implements IEmailOutboxRepository {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly transactionClient?: Prisma.TransactionClient
  ) {}

  private get db(): PrismaClient | Prisma.TransactionClient {
    return this.transactionClient ?? this.prisma;
  }

  async claimAvailable(lockToken: string, now: Date, staleBefore: Date) {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.outboxEmail.updateMany({
        where: {
          status: OutboxEmailStatus.PROCESSING,
          lockedAt: { lt: staleBefore },
        },
        data: {
          status: OutboxEmailStatus.PENDING,
          lockedAt: null,
          lockToken: null,
          availableAt: now,
        },
      });

      const job = await transaction.outboxEmail.findFirst({
        where: {
          status: OutboxEmailStatus.PENDING,
          availableAt: { lte: now },
          lockedAt: null,
          lockToken: null,
        },
        orderBy: { availableAt: "asc" },
      });

      if (!job) {
        return null;
      }

      const claimed = await transaction.outboxEmail.updateMany({
        where: {
          id: job.id,
          status: OutboxEmailStatus.PENDING,
          availableAt: { lte: now },
          lockedAt: null,
          lockToken: null,
        },
        data: {
          status: OutboxEmailStatus.PROCESSING,
          lockedAt: now,
          lockToken,
        },
      });

      if (claimed.count !== 1) {
        return null;
      }

      return transaction.outboxEmail.findUnique({ where: { id: job.id } });
    });
  }

  async markSent(id: string, lockToken: string): Promise<boolean> {
    const result = await this.db.outboxEmail.updateMany({
      where: {
        id,
        status: OutboxEmailStatus.PROCESSING,
        lockToken,
      },
      data: {
        status: OutboxEmailStatus.SENT,
        sentAt: new Date(),
        lockedAt: null,
        lockToken: null,
      },
    });

    return result.count === 1;
  }

  async markFailed(
    id: string,
    lockToken: string,
    attempts: number,
    status: "PENDING" | "FAILED",
    availableAt: Date,
    lastError: string
  ): Promise<boolean> {
    const result = await this.db.outboxEmail.updateMany({
      where: {
        id,
        status: OutboxEmailStatus.PROCESSING,
        lockToken,
      },
      data: {
        status:
          status === "PENDING"
            ? OutboxEmailStatus.PENDING
            : OutboxEmailStatus.FAILED,
        attempts,
        availableAt,
        lastError,
        lockedAt: null,
        lockToken: null,
      },
    });

    return result.count === 1;
  }
}

export default EmailOutboxRepository;

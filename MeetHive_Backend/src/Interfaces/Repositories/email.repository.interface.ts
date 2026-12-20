import type { OutboxEmail } from "@prisma/client";

interface IEmailOutboxRepository {
  claimAvailable(
    lockToken: string,
    now: Date,
    staleBefore: Date
  ): Promise<OutboxEmail | null>;
  markSent(id: string, lockToken: string): Promise<boolean>;
  markFailed(
    id: string,
    lockToken: string,
    attempts: number,
    status: "PENDING" | "FAILED",
    availableAt: Date,
    lastError: string
  ): Promise<boolean>;
}

export default IEmailOutboxRepository;

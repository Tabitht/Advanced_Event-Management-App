import type { Prisma, TicketFulfillment } from "@prisma/client";

export type TicketFulfillmentWithOrder = Prisma.TicketFulfillmentGetPayload<{
  include: {
    order: {
      include: {
        orderItems: true;
        ticketsMaster: {
          include: {
            items: {
              include: { tickets: true };
            };
          };
        };
      };
    };
  };
}>;

interface ITicketFulfillmentRepository {
  transaction<T>(
    callback: (repository: ITicketFulfillmentRepository) => Promise<T>
  ): Promise<T>;

  claimAvailable(
    lockToken: string,
    now: Date,
    staleBefore: Date
  ): Promise<TicketFulfillment | null>;

  findClaimedFulfillment(
    fulfillmentId: string,
    lockToken: string
  ): Promise<TicketFulfillmentWithOrder | null>;

  createTicketMaster(
    orderId: string,
    masterCode: string,
    items: Array<{ orderItemId: string; ticketCodes: string[] }>
  ): Promise<void>;

  markCompleted(fulfillmentId: string, lockToken: string): Promise<boolean>;

  markFailed(
    fulfillmentId: string,
    lockToken: string,
    attempts: number,
    status: "PENDING" | "FAILED",
    availableAt: Date,
    lastError: string
  ): Promise<boolean>;
}

export default ITicketFulfillmentRepository;

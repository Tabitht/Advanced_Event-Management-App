import { randomUUID } from "node:crypto";
import { OrderStatus } from "@prisma/client";

import type ITicketFulfillmentRepository from "../Interfaces/Repositories/ticketFulfillment.repository.interface.js";
import type ITicketFulfillmentService from "../Interfaces/Services/ticketFulfillment.service.interface.js";
import logger from "../Config/logger.js";

const STALE_LOCK_MINUTES = 10;
const RETRY_BASE_SECONDS = 30;

class TicketFulfillmentService implements ITicketFulfillmentService {
  constructor(private readonly repository: ITicketFulfillmentRepository) {}

  async processOne(): Promise<void> {
    const now = new Date();
    const staleBefore = new Date(
      now.getTime() - STALE_LOCK_MINUTES * 60 * 1000
    );
    const lockToken = randomUUID();
    const fulfillment = await this.repository.claimAvailable(
      lockToken,
      now,
      staleBefore
    );

    if (!fulfillment) {
      return;
    }

    try {
      const ticketCount = await this.repository.transaction(
        async (repository) => {
          const claimed = await repository.findClaimedFulfillment(
            fulfillment.id,
            lockToken
          );

          if (!claimed) {
            throw new Error("Ticket fulfillment lock lost");
          }

          if (claimed.order.status !== OrderStatus.PAID) {
            throw new Error("Tickets can only be generated for paid orders");
          }
          const expectedTicketCount = claimed.order.orderItems.reduce<number>(
            (sum: number, item: { quantity: number }) => sum + item.quantity,
            0
          );

          if (claimed.order.ticketsMaster) {
            const masterItems = claimed.order.ticketsMaster.items;

            if (masterItems.length !== claimed.order.orderItems.length) {
              throw new Error(
                "Existing ticket master has an incorrect ticket quantity"
              );
            }
            const itemsByOrderItemId = new Map<
              string,
              (typeof masterItems)[number]
            >(masterItems.map((item) => [item.orderItemId, item] as const));

            for (const orderItem of claimed.order.orderItems) {
              const masterItem = itemsByOrderItemId.get(orderItem.id);

              if (
                !masterItem ||
                masterItem.tickets.length !== orderItem.quantity
              ) {
                throw new Error(
                  "Existing ticket master has an incorrect ticket quantity"
                );
              }
            }
          } else {
            await repository.createTicketMaster(
              claimed.orderId,
              randomUUID(),
              claimed.order.orderItems.map((item) => ({
                orderItemId: item.id,
                ticketCodes: Array.from({ length: item.quantity }, () =>
                  randomUUID()
                ),
              }))
            );
          }

          const completed = await repository.markCompleted(
            fulfillment.id,
            lockToken
          );

          if (!completed) {
            throw new Error("Ticket fulfillment lock lost");
          }

          return expectedTicketCount;
        }
      );

      logger.info(
        {
          event: "ticket.fulfillment.completed",
          fulfillmentId: fulfillment.id,
          orderId: fulfillment.orderId,
          ticketCount,
        },
        "Ticket fulfillment completed."
      );
    } catch (error) {
      const attempts = fulfillment.attempts + 1;
      const retryable = attempts < fulfillment.maxAttempts;
      const backoffSeconds =
        RETRY_BASE_SECONDS * 2 ** Math.max(0, attempts - 1);

      await this.repository.markFailed(
        fulfillment.id,
        lockToken,
        attempts,
        retryable ? "PENDING" : "FAILED",
        new Date(now.getTime() + backoffSeconds * 1000),
        error instanceof Error ? error.name : "UnknownError"
      );

      logger.error(
        {
          event: "ticket.fulfillment.failed",
          fulfillmentId: fulfillment.id,
          orderId: fulfillment.orderId,
          attempts,
          retryable,
          errorName: error instanceof Error ? error.name : "UnknownError",
        },
        "Ticket fulfillment failed."
      );
    }
  }
}

export default TicketFulfillmentService;

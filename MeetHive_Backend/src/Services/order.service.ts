import { Prisma, type Order } from "@prisma/client";

import type IOrderRepository from "../Interfaces/Repositories/order.repository.interface.js";
import type IOrderService from "../Interfaces/Services/order.service.interface.js";
import type {
  CreateOrderInput,
  CreatedPendingOrder,
} from "../Types/order.types.js";
import HttpError from "../Utils/httpError.js";
import logger from "../Config/logger.js";
import { generateOrderReference } from "../Utils/generateReference.js";

const ORDER_EXPIRY_MINUTES = 15;
const MAX_TRANSACTION_RETRIES = 3;

const isSerializationConflict = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2034";

class OrderService implements IOrderService {
  constructor(private readonly repository: IOrderRepository) {}

  async create(input: CreateOrderInput): Promise<CreatedPendingOrder> {
    if (!input.items.length) {
      throw new HttpError(400, "At least one ticket item is required");
    }

    const groupedItems = new Map<string, number>();

    for (const item of input.items) {
      if (
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 10
      ) {
        throw new HttpError(400, "Invalid ticket quantity");
      }

      const groupedQuantity =
        (groupedItems.get(item.ticketTypeId) ?? 0) + item.quantity;

      if (groupedQuantity > 10) {
        throw new HttpError(400, "Invalid ticket quantity");
      }

      groupedItems.set(item.ticketTypeId, groupedQuantity);
    }

    for (let attempt = 1; attempt <= MAX_TRANSACTION_RETRIES; attempt += 1) {
      try {
        const created = await this.repository.transaction(
          async (repository) => {
            const event = await repository.findEventById(input.eventId);

            if (!event || event.isArchived || event.isPublished !== true) {
              throw new HttpError(400, "Event is not available for purchase");
            }

            if (event.endAt.getTime() <= Date.now()) {
              throw new HttpError(400, "Event has already ended");
            }

            let totalAmount = 0;
            const lineItems: Array<{
              ticketTypeId: string;
              quantity: number;
              unitPrice: number;
              totalPrice: number;
            }> = [];

            for (const [ticketTypeId, quantity] of groupedItems) {
              const ticketType =
                await repository.findTicketTypeById(ticketTypeId);

              if (
                !ticketType ||
                ticketType.eventId !== event.id ||
                !ticketType.isActive
              ) {
                throw new HttpError(400, "Invalid ticket type");
              }

              const now = new Date();

              if (
                (ticketType.saleStartsAt && ticketType.saleStartsAt > now) ||
                (ticketType.saleEndsAt && ticketType.saleEndsAt <= now)
              ) {
                throw new HttpError(400, "Ticket type is not on sale");
              }

              if (
                !Number.isSafeInteger(ticketType.price) ||
                ticketType.price < 0
              ) {
                throw new HttpError(400, "Invalid ticket price");
              }

              const lineTotal = ticketType.price * quantity;

              if (!Number.isSafeInteger(lineTotal)) {
                throw new HttpError(400, "Purchase amount is too large");
              }

              totalAmount += lineTotal;

              if (!Number.isSafeInteger(totalAmount)) {
                throw new HttpError(400, "Purchase amount is too large");
              }

              const reserved = await repository.reserveInventory(
                ticketTypeId,
                quantity
              );

              if (!reserved) {
                throw new HttpError(409, "Not enough tickets available");
              }

              lineItems.push({
                ticketTypeId,
                quantity,
                unitPrice: ticketType.price,
                totalPrice: lineTotal,
              });
            }

            const orderReference = generateOrderReference();
            const order = await repository.createOrder({
              userId: input.userId,
              organizerId: event.organizerId,
              eventId: event.id,
              orderReference,
              totalAmount,
              currency: "NGN",
              expiresAt: new Date(
                Date.now() + ORDER_EXPIRY_MINUTES * 60 * 1000
              ),
              items: lineItems,
            });

            const payment = await repository.createPayment({
              orderId: order.id,
              reference: orderReference,
              amount: totalAmount,
              currency: order.currency,
            });

            return {
              orderId: order.id,
              paymentId: payment.id,
              orderReference,
              totalAmount,
            };
          }
        );

        logger.info(
          {
            event: "order.created",
            orderId: created.orderId,
            userId: input.userId,
            eventId: input.eventId,
            totalAmount: created.totalAmount,
          },
          "Pending order created and inventory reserved."
        );

        return created;
      } catch (error: unknown) {
        if (
          isSerializationConflict(error) &&
          attempt < MAX_TRANSACTION_RETRIES
        ) {
          continue;
        }

        throw error;
      }
    }

    throw new HttpError(409, "Unable to create order due to concurrency");
  }

  async getById(userId: string, orderId: string): Promise<Order> {
    const order = await this.repository.findById(orderId);

    if (!order) {
      throw new HttpError(404, "Order not found");
    }

    if (order.userId !== userId) {
      throw new HttpError(403, "You cannot access this order");
    }

    return order;
  }

  async list(userId: string): Promise<Order[]> {
    return this.repository.findByUserId(userId);
  }

  async expirePending(now: Date): Promise<number> {
    return this.repository.transaction(async (repository) => {
      const expiredOrders = await repository.findExpiredPending(now);
      let count = 0;

      for (const order of expiredOrders) {
        const marked = await repository.markExpired(order.id, now);

        if (!marked) {
          continue;
        }

        for (const item of order.orderItems) {
          const released = await repository.releaseReservation(
            item.ticketTypeId,
            item.quantity
          );

          if (!released) {
            throw new HttpError(
              409,
              "Unable to release expired order inventory"
            );
          }
        }

        count += 1;
      }

      if (count > 0) {
        logger.info(
          { event: "orders.expired", count },
          "Expired pending orders processed."
        );
      }

      return count;
    });
  }
}

export default OrderService;

import type { Order } from "@prisma/client";

import type {
  CreateOrderInput,
  CreatedPendingOrder,
} from "../../Types/order.types.js";

interface IOrderService {
  create(input: CreateOrderInput): Promise<CreatedPendingOrder>;
  getById(userId: string, orderId: string): Promise<Order>;
  list(userId: string): Promise<Order[]>;
  expirePending(now: Date): Promise<number>;
}

export default IOrderService;

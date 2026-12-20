interface OrderItemInput {
  ticketTypeId: string;
  quantity: number;
}

interface CreateOrderInput {
  userId: string;
  eventId: string;
  items: OrderItemInput[];
}

interface CreatedPendingOrder {
  orderId: string;
  paymentId: string;
  orderReference: string;
  totalAmount: number;
}

export type { OrderItemInput, CreateOrderInput, CreatedPendingOrder };

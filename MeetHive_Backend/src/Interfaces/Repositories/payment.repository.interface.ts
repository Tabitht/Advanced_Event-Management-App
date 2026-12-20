import type { Prisma } from "@prisma/client";

export type PaymentWithOrder = Prisma.PaymentGetPayload<{
  include: { order: true };
}>;

export type PaymentWithOrderItems = Prisma.PaymentGetPayload<{
  include: {
    order: {
      include: {
        orderItems: true;
        ticketsMaster: true;
      };
    };
  };
}>;

interface IPaymentRepository {
  transaction<T>(
    callback: (repository: IPaymentRepository) => Promise<T>
  ): Promise<T>;

  findByIdWithOrder(paymentId: string): Promise<PaymentWithOrder | null>;

  findByProviderTxId(reference: string): Promise<PaymentWithOrderItems | null>;

  setProviderTxId(paymentId: string, reference: string): Promise<boolean>;

  getProviderTxId(paymentId: string): Promise<string | null>;

  findForConfirmation(paymentId: string): Promise<PaymentWithOrderItems | null>;

  convertReservation(ticketTypeId: string, quantity: number): Promise<boolean>;

  upsertFulfillment(orderId: string): Promise<void>;

  createFulfillment(orderId: string): Promise<void>;

  markPaymentSuccess(paymentId: string): Promise<boolean>;

  markOrderPaid(orderId: string): Promise<boolean>;
}

export default IPaymentRepository;

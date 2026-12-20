import type IOrderService from "../Interfaces/Services/order.service.interface.js";
import type IPurchaseService from "../Interfaces/Services/purchase.service.interface.js";
import type { InitializeTicketPurchaseInput } from "../Types/purchase.types.js";
import HttpError from "../Utils/httpError.js";
import logger from "../Config/logger.js";

interface IPaymentInitializationService {
  initializeOrderPayment(params: {
    paymentId: string;
    email: string;
  }): Promise<{
    authorizationUrl: string;
    accessCode: string;
    reference: string;
  }>;
}

class PurchaseService implements IPurchaseService {
  constructor(
    private readonly orderService: IOrderService,
    private readonly paymentService: IPaymentInitializationService
  ) {}

  async initializeTicketPurchase(
    input: InitializeTicketPurchaseInput
  ): Promise<{
    result: {
      authorizationUrl: string;
      accessCode: string;
      reference: string;
    };
    success: boolean;
    message: string;
  }> {
    if (!input.userId) {
      throw new HttpError(401, "Authentication is required");
    }

    const order = await this.orderService.create({
      userId: input.userId,
      eventId: input.eventId,
      items: [
        {
          ticketTypeId: input.ticketTypeId,
          quantity: input.quantity,
        },
      ],
    });

    const result = await this.paymentService.initializeOrderPayment({
      paymentId: order.paymentId,
      email: input.payerEmail,
    });

    logger.info(
      {
        event: "purchase.payment_initialized",
        orderId: order.orderId,
        paymentId: order.paymentId,
        userId: input.userId,
      },
      "Purchase payment initialized."
    );

    return {
      result,
      success: true,
      message:
        "Payment initiated successfully. Proceed to the payment provider.",
    };
  }
}

export default PurchaseService;

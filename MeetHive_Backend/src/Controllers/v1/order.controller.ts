import type { NextFunction, Response } from "express";

import type IOrderService from "../../Interfaces/Services/order.service.interface.js";
import type { AuthenticationRequest } from "../../Types/user.types.js";
import HttpError from "../../Utils/httpError.js";

class OrderController {
  constructor(private readonly service: IOrderService) {}

  getById = async (
    request: AuthenticationRequest,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = request.user?.id;
      const orderId = request.params.orderId;

      if (!userId || !orderId) {
        throw new HttpError(400, "Authentication and order ID are required");
      }

      const order = await this.service.getById(userId, orderId);
      response.status(200).json({ success: true, data: order });
    } catch (error) {
      next(error);
    }
  };

  list = async (
    request: AuthenticationRequest,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = request.user?.id;

      if (!userId) {
        throw new HttpError(401, "Authentication is required");
      }

      const orders = await this.service.list(userId);
      response.status(200).json({ success: true, data: orders });
    } catch (error) {
      next(error);
    }
  };
}

export default OrderController;

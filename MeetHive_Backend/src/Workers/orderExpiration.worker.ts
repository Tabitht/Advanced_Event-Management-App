/**
 * @module src/Workers/orderExpiration.worker.ts
 * @description Expires pending orders and releases their reservations.
 */

import BasePollingWorker from "./basePolling.worker.js";

import type IOrderService from "../Interfaces/Services/order.service.interface.js";

import logger from "../Config/logger.js";

const DEFAULT_POLL_INTERVAL_MS = 60_000;

class OrderExpirationWorker extends BasePollingWorker {
  constructor(private readonly orderService: IOrderService) {
    super("order.expiration", DEFAULT_POLL_INTERVAL_MS);
  }

  async runOnce(): Promise<void> {
    const count = await this.orderService.expirePending(new Date());

    if (count > 0) {
      logger.info(
        {
          event: "order.expiration.worker_completed",
          count,
        },
        "Expired orders processed."
      );
    }
  }
}

export default OrderExpirationWorker;

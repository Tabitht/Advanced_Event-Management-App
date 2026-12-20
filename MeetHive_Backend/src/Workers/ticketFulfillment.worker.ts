/**
 * @module src/Workers/ticketFulfillment.worker.ts
 * @description Processes pending ticket fulfillment jobs.
 */

import BasePollingWorker from "./basePolling.worker.js";

import type ITicketFulfillmentService from "../Interfaces/Services/ticketFulfillment.service.interface.js";

const DEFAULT_POLL_INTERVAL_MS = 10_000;

class TicketFulfillmentWorker extends BasePollingWorker {
  constructor(private readonly service: ITicketFulfillmentService) {
    super("ticket.fulfillment", DEFAULT_POLL_INTERVAL_MS);
  }

  async runOnce(): Promise<void> {
    await this.service.processOne();
  }
}

export default TicketFulfillmentWorker;

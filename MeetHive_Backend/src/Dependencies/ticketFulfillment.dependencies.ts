import prisma from "../Config/prisma.js";
import TicketFulfillmentRepository from "../Repositories/ticketFulfillment.repository.js";
import TicketFulfillmentService from "../Services/ticketFulfillment.service.js";
import TicketFulfillmentWorker from "../Workers/ticketFulfillment.worker.js";

const ticketFulfillmentRepository = new TicketFulfillmentRepository(prisma);

const ticketFulfillmentService = new TicketFulfillmentService(
  ticketFulfillmentRepository
);

const ticketFulfillmentWorker = new TicketFulfillmentWorker(
  ticketFulfillmentService
);

export {
  ticketFulfillmentRepository,
  ticketFulfillmentService,
  ticketFulfillmentWorker,
};

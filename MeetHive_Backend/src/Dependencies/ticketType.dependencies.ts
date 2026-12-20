import prisma from "../Config/prisma.js";
import TicketTypeRepository from "../Repositories/ticketType.repository.js";
import TicketTypeService from "../Services/ticketType.service.js";
import TicketTypeController from "../Controllers/v1/ticketType.controller.js";

const ticketTypeRepository = new TicketTypeRepository(prisma);
const ticketTypeService = new TicketTypeService(ticketTypeRepository);
const ticketTypeController = new TicketTypeController(ticketTypeService);

export { ticketTypeRepository, ticketTypeService, ticketTypeController };

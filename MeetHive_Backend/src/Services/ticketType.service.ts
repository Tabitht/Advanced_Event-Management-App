import type { EventTicketType } from "@prisma/client";

import type ITicketTypeRepository from "../Interfaces/Repositories/ticketType.repository.interface.js";
import type ITicketTypeService from "../Interfaces/Services/ticketType.service.interface.js";
import type {
  TicketTypeData,
  UpdateTicketTypeData,
} from "../Types/ticketType.types.js";
import HttpError from "../Utils/httpError.js";
import logger from "../Config/logger.js";

class TicketTypeService implements ITicketTypeService {
  constructor(private readonly repository: ITicketTypeRepository) {}

  async create(
    userId: string,
    eventId: string,
    data: TicketTypeData
  ): Promise<EventTicketType> {
    const organizer = await this.repository.findOrganizerByUserId(userId);
    const event = await this.repository.findEventById(eventId);

    if (!organizer || !event || event.organizerId !== organizer.id) {
      throw new HttpError(403, "You cannot manage ticket types for this event");
    }

    const ticketType = await this.repository.create(eventId, data);

    logger.info(
      {
        event: "ticket_type.created",
        ticketTypeId: ticketType.id,
        eventId,
        organizerId: organizer.id,
      },
      "Ticket type created."
    );

    return ticketType;
  }

  async update(
    userId: string,
    ticketTypeId: string,
    data: UpdateTicketTypeData
  ): Promise<EventTicketType> {
    const ticketType = await this.repository.findById(ticketTypeId);

    if (!ticketType) {
      throw new HttpError(404, "Ticket type not found");
    }

    const organizer = await this.repository.findOrganizerByUserId(userId);
    const event = await this.repository.findEventById(ticketType.eventId);

    if (!organizer || !event || event.organizerId !== organizer.id) {
      throw new HttpError(403, "You cannot manage this ticket type");
    }

    if (
      data.quantity !== undefined &&
      data.quantity < ticketType.sold + ticketType.reserved
    ) {
      throw new HttpError(
        409,
        "Ticket quantity cannot be lower than sold or reserved inventory"
      );
    }

    const updated = await this.repository.update(ticketTypeId, data);

    logger.info(
      {
        event: "ticket_type.updated",
        ticketTypeId,
        eventId: ticketType.eventId,
      },
      "Ticket type updated."
    );

    return updated;
  }

  async list(eventId: string): Promise<EventTicketType[]> {
    return this.repository.list(eventId);
  }
}

export default TicketTypeService;

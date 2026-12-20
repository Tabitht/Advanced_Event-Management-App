import type { EventTicketType } from "@prisma/client";

import type {
  TicketTypeData,
  UpdateTicketTypeData,
} from "../../Types/ticketType.types.js";

interface ITicketTypeRepository {
  findOrganizerByUserId(userId: string): Promise<{ id: string } | null>;
  findEventById(
    eventId: string
  ): Promise<{ id: string; organizerId: string } | null>;
  findById(ticketTypeId: string): Promise<EventTicketType | null>;
  create(eventId: string, data: TicketTypeData): Promise<EventTicketType>;
  update(
    ticketTypeId: string,
    data: UpdateTicketTypeData
  ): Promise<EventTicketType>;
  list(eventId: string): Promise<EventTicketType[]>;
}

export default ITicketTypeRepository;

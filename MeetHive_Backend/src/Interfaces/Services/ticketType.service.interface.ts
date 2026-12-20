import type { EventTicketType } from "@prisma/client";

import type {
  TicketTypeData,
  UpdateTicketTypeData,
} from "../../Types/ticketType.types.js";

interface ITicketTypeService {
  create(
    userId: string,
    eventId: string,
    data: TicketTypeData
  ): Promise<EventTicketType>;
  update(
    userId: string,
    ticketTypeId: string,
    data: UpdateTicketTypeData
  ): Promise<EventTicketType>;
  list(eventId: string): Promise<EventTicketType[]>;
}

export default ITicketTypeService;

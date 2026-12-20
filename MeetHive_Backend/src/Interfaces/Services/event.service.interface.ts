import type { Event } from "@prisma/client";

import type {
  EventData,
  EventListQuery,
  UpdateEventData,
} from "../../Types/event.type.js";

interface IEventService {
  create(userId: string, data: EventData): Promise<Event>;
  update(
    userId: string,
    eventId: string,
    data: UpdateEventData
  ): Promise<Event>;
  publish(userId: string, eventId: string): Promise<Event>;
  archive(userId: string, eventId: string): Promise<Event>;
  getById(eventId: string): Promise<Event>;
  list(query: EventListQuery): Promise<{ events: Event[]; total: number }>;
}

export default IEventService;

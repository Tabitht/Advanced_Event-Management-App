import type { Event } from "@prisma/client";

import type {
  EventData,
  EventListQuery,
  UpdateEventData,
} from "../../Types/event.type.js";

interface IEventRepository {
  findOrganizerByUserId(userId: string): Promise<{ id: string } | null>;
  findById(eventId: string): Promise<Event | null>;
  create(organizerId: string, data: EventData): Promise<Event>;
  update(eventId: string, data: UpdateEventData): Promise<Event>;
  list(query: EventListQuery): Promise<{
    events: Event[];
    total: number;
  }>;
  findByIdWithOrganizer(eventId: string): Promise<Event | null>;
}

export default IEventRepository;

import type { Event } from "@prisma/client";

import type IEventRepository from "../Interfaces/Repositories/event.repository.interface.js";
import type IEventService from "../Interfaces/Services/event.service.interface.js";
import type {
  EventData,
  EventListQuery,
  UpdateEventData,
} from "../Types/event.type.js";
import HttpError from "../Utils/httpError.js";
import logger from "../Config/logger.js";

class EventService implements IEventService {
  constructor(private readonly repository: IEventRepository) {}

  private async assertOwner(userId: string, eventId: string): Promise<Event> {
    const event = await this.repository.findById(eventId);

    if (!event) {
      throw new HttpError(404, "Event not found");
    }

    const organizer = await this.repository.findOrganizerByUserId(userId);

    if (!organizer || event.organizerId !== organizer.id) {
      throw new HttpError(403, "You cannot manage this event");
    }

    return event;
  }

  async create(userId: string, data: EventData): Promise<Event> {
    const organizer = await this.repository.findOrganizerByUserId(userId);

    if (!organizer) {
      throw new HttpError(403, "Create an organizer profile first");
    }

    const event = await this.repository.create(organizer.id, data);

    logger.info(
      { event: "event.created", eventId: event.id, organizerId: organizer.id },
      "Event created."
    );

    return event;
  }

  async update(
    userId: string,
    eventId: string,
    data: UpdateEventData
  ): Promise<Event> {
    const event = await this.assertOwner(userId, eventId);

    if (event.isPublished) {
      throw new HttpError(409, "Published events cannot be modified");
    }

    const startAt = data.startAt ?? event.startAt;
    const endAt = data.endAt ?? event.endAt;

    if (endAt <= startAt) {
      throw new HttpError(400, "Event end date must be after start date");
    }

    const updated = await this.repository.update(eventId, data);

    logger.info({ event: "event.updated", eventId, userId }, "Event updated.");

    return updated;
  }

  async publish(userId: string, eventId: string): Promise<Event> {
    const event = await this.assertOwner(userId, eventId);

    if (event.isArchived) {
      throw new HttpError(409, "Archived events cannot be published");
    }

    if (event.isPublished) {
      throw new HttpError(409, "Event is already published");
    }

    const published = await this.repository.update(eventId, {
      isPublished: true,
    });

    logger.info(
      { event: "event.published", eventId, userId },
      "Event published."
    );

    return published;
  }

  async archive(userId: string, eventId: string): Promise<Event> {
    const event = await this.assertOwner(userId, eventId);

    if (event.isArchived) {
      throw new HttpError(409, "Event is already archived");
    }

    const archived = await this.repository.update(eventId, {
      isArchived: true,
      isPublished: false,
    });

    logger.info(
      { event: "event.archived", eventId, userId },
      "Event archived."
    );

    return archived;
  }

  async getById(eventId: string): Promise<Event> {
    const event = await this.repository.findByIdWithOrganizer(eventId);

    if (!event) {
      throw new HttpError(404, "Event not found");
    }

    return event;
  }

  async list(query: EventListQuery) {
    return this.repository.list(query);
  }
}

export default EventService;

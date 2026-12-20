import { describe, expect, it, vi } from "vitest";
import type { Event } from "@prisma/client";

import EventService from "../../src/Services/event.service.js";
import type IEventRepository from "../../src/Interfaces/Repositories/event.repository.interface.js";

class TestEventRepository implements IEventRepository {
  findOrganizerByUserId = vi.fn<IEventRepository["findOrganizerByUserId"]>();
  findById = vi.fn<IEventRepository["findById"]>();
  create = vi.fn<IEventRepository["create"]>();
  update = vi.fn<IEventRepository["update"]>();
  list = vi.fn<IEventRepository["list"]>();
  findByIdWithOrganizer = vi.fn<IEventRepository["findByIdWithOrganizer"]>();
}

const createEvent = (overrides: Partial<Event> = {}): Event => ({
  id: "event-1",
  organizerId: "organizer-1",
  title: "Production Event",
  description: "A complete event",
  category: "Technology",
  startAt: new Date("2099-01-01T00:00:00.000Z"),
  endAt: new Date("2099-01-01T02:00:00.000Z"),
  location: "Lagos",
  capacity: 100,
  isPublished: false,
  isArchived: false,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  ...overrides,
});

describe("EventService", () => {
  it("creates an event for the authenticated organizer", async () => {
    const repository = new TestEventRepository();
    const event = createEvent();

    repository.findOrganizerByUserId.mockResolvedValue({
      id: "organizer-1",
    });
    repository.create.mockResolvedValue(event);

    const service = new EventService(repository);
    const result = await service.create("user-1", {
      title: event.title,
      description: event.description ?? undefined,
      category: event.category ?? undefined,
      startAt: event.startAt,
      endAt: event.endAt,
      location: event.location,
      capacity: event.capacity ?? undefined,
    });

    expect(result).toBe(event);
    expect(repository.create).toHaveBeenCalledWith(
      "organizer-1",
      expect.anything()
    );
  });

  it("rejects management by a non-owner", async () => {
    const repository = new TestEventRepository();

    repository.findById.mockResolvedValue(createEvent());
    repository.findOrganizerByUserId.mockResolvedValue({
      id: "different-organizer",
    });

    const service = new EventService(repository);

    await expect(
      service.update("user-1", "event-1", { title: "Changed" })
    ).rejects.toMatchObject({ status: 403 });
  });

  it("does not allow modifying a published event", async () => {
    const repository = new TestEventRepository();

    repository.findById.mockResolvedValue(createEvent({ isPublished: true }));
    repository.findOrganizerByUserId.mockResolvedValue({
      id: "organizer-1",
    });

    const service = new EventService(repository);

    await expect(
      service.update("user-1", "event-1", { title: "Changed" })
    ).rejects.toMatchObject({ status: 409 });
  });
});

import { describe, expect, it, vi } from "vitest";
import type { Organizer } from "@prisma/client";

import OrganizerService from "../../src/Services/organizer.service.js";
import type IOrganizerRepository from "../../src/Interfaces/Repositories/organizer.repository.interface.js";

class TestOrganizerRepository implements IOrganizerRepository {
  transaction = vi.fn<IOrganizerRepository["transaction"]>();
  findByUserId = vi.fn<IOrganizerRepository["findByUserId"]>();
  findById = vi.fn<IOrganizerRepository["findById"]>();
  findByIdWithUpcomingEvents =
    vi.fn<IOrganizerRepository["findByIdWithUpcomingEvents"]>();
  findMany = vi.fn<IOrganizerRepository["findMany"]>();
  create = vi.fn<IOrganizerRepository["create"]>();
  update = vi.fn<IOrganizerRepository["update"]>();
  promoteUserToOrganizer =
    vi.fn<IOrganizerRepository["promoteUserToOrganizer"]>();
}

const createOrganizer = (overrides: Partial<Organizer> = {}): Organizer => ({
  id: "organizer-1",
  userId: "user-1",
  name: "Test Organizer",
  slug: "test-organizer",
  bio: null,
  logoUrl: null,
  bannerUrl: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  ...overrides,
});

describe("OrganizerService", () => {
  it("creates a profile and promotes the authenticated user", async () => {
    const repository = new TestOrganizerRepository();
    const organizer = createOrganizer();

    repository.findByUserId.mockResolvedValue(null);
    repository.create.mockResolvedValue(organizer);
    repository.promoteUserToOrganizer.mockResolvedValue();
    repository.transaction.mockImplementation(async (callback) =>
      callback(repository)
    );

    const service = new OrganizerService(repository);
    const result = await service.create("user-1", {
      name: "Test Organizer",
    });

    expect(result).toBe(organizer);
    expect(repository.create).toHaveBeenCalledWith("user-1", {
      name: "Test Organizer",
    });
    expect(repository.promoteUserToOrganizer).toHaveBeenCalledWith("user-1");
  });

  it("rejects updates from a non-owner", async () => {
    const repository = new TestOrganizerRepository();

    repository.findById.mockResolvedValue(createOrganizer());

    const service = new OrganizerService(repository);

    await expect(
      service.update("different-user", "organizer-1", { bio: "Updated" })
    ).rejects.toMatchObject({
      status: 403,
    });

    expect(repository.update).not.toHaveBeenCalled();
  });
});

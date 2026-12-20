import type { Organizer } from "@prisma/client";

import type IOrganizerRepository from "../Interfaces/Repositories/organizer.repository.interface.js";
import type IOrganizerService from "../Interfaces/Services/organizer.service.interface.js";
import type {
  OrganizerData,
  UpdateOrganizerData,
} from "../Types/organizer.types.js";
import HttpError from "../Utils/httpError.js";
import logger from "../Config/logger.js";

class OrganizerService implements IOrganizerService {
  constructor(private readonly repository: IOrganizerRepository) {}

  async create(userId: string, data: OrganizerData): Promise<Organizer> {
    const existing = await this.repository.findByUserId(userId);

    if (existing) {
      throw new HttpError(409, "Organizer profile already exists");
    }

    const organizer = await this.repository.transaction(async (repository) => {
      const organizer = await repository.create(userId, data);
      await repository.promoteUserToOrganizer(userId);
      return organizer;
    });

    logger.info(
      { event: "organizer.created", organizerId: organizer.id, userId },
      "Organizer profile created."
    );

    return organizer;
  }

  async getAuthenticated(userId: string): Promise<Organizer> {
    const organizer = await this.repository.findByUserId(userId);

    if (!organizer) {
      throw new HttpError(404, "Organizer profile not found");
    }

    return organizer;
  }

  async update(
    userId: string,
    organizerId: string,
    data: UpdateOrganizerData
  ): Promise<Organizer> {
    const organizer = await this.repository.findById(organizerId);

    if (!organizer) {
      throw new HttpError(404, "Organizer profile not found");
    }

    if (organizer.userId !== userId) {
      throw new HttpError(403, "You cannot update this organizer profile");
    }

    const updated = await this.repository.update(organizerId, data);

    logger.info(
      { event: "organizer.updated", organizerId, userId },
      "Organizer profile updated."
    );

    return updated;
  }

  async getById(organizerId: string): Promise<Organizer> {
    const organizer =
      await this.repository.findByIdWithUpcomingEvents(organizerId);

    if (!organizer) {
      throw new HttpError(404, "Organizer profile not found");
    }

    return organizer;
  }

  async getAll(): Promise<Organizer[]> {
    return this.repository.findMany();
  }
}

export default OrganizerService;

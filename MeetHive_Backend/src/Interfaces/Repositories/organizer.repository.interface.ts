import type { Organizer } from "@prisma/client";

import type {
  OrganizerData,
  UpdateOrganizerData,
} from "../../Types/organizer.types.js";

interface IOrganizerRepository {
  transaction<T>(
    callback: (repository: IOrganizerRepository) => Promise<T>
  ): Promise<T>;

  findByUserId(userId: string): Promise<Organizer | null>;
  findById(organizerId: string): Promise<Organizer | null>;
  findByIdWithUpcomingEvents(organizerId: string): Promise<Organizer | null>;
  findMany(): Promise<Organizer[]>;
  create(userId: string, data: OrganizerData): Promise<Organizer>;
  update(organizerId: string, data: UpdateOrganizerData): Promise<Organizer>;
  promoteUserToOrganizer(userId: string): Promise<void>;
}

export default IOrganizerRepository;

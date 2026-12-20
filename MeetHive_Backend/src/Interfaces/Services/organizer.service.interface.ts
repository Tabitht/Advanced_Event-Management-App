import type { Organizer } from "@prisma/client";

import type {
  OrganizerData,
  UpdateOrganizerData,
} from "../../Types/organizer.types.js";

interface IOrganizerService {
  create(userId: string, data: OrganizerData): Promise<Organizer>;
  getAuthenticated(userId: string): Promise<Organizer>;
  update(
    userId: string,
    organizerId: string,
    data: UpdateOrganizerData
  ): Promise<Organizer>;
  getById(organizerId: string): Promise<Organizer>;
  getAll(): Promise<Organizer[]>;
}

export default IOrganizerService;

import type { PrismaClient } from "@prisma/client";

import type ITicketTypeRepository from "../Interfaces/Repositories/ticketType.repository.interface.js";
import type {
  TicketTypeData,
  UpdateTicketTypeData,
} from "../Types/ticketType.types.js";

class TicketTypeRepository implements ITicketTypeRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findOrganizerByUserId(userId: string) {
    return this.prisma.organizer.findUnique({
      where: { userId },
      select: { id: true },
    });
  }

  async findEventById(eventId: string) {
    return this.prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true, organizerId: true },
    });
  }

  async findById(ticketTypeId: string) {
    return this.prisma.eventTicketType.findUnique({
      where: { id: ticketTypeId },
    });
  }

  async create(eventId: string, data: TicketTypeData) {
    return this.prisma.eventTicketType.create({
      data: {
        eventId,
        name: data.name,
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        price: data.price,
        quantity: data.quantity,
        ...(data.saleStartsAt !== undefined
          ? { saleStartsAt: data.saleStartsAt }
          : {}),
        ...(data.saleEndsAt !== undefined
          ? { saleEndsAt: data.saleEndsAt }
          : {}),
        isActive: data.isActive ?? true,
      },
    });
  }

  async update(ticketTypeId: string, data: UpdateTicketTypeData) {
    return this.prisma.eventTicketType.update({
      where: { id: ticketTypeId },
      data,
    });
  }

  async list(eventId: string) {
    return this.prisma.eventTicketType.findMany({
      where: { eventId },
      orderBy: { createdAt: "asc" },
    });
  }
}

export default TicketTypeRepository;

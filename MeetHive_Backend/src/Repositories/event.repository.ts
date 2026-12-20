import type { Prisma, PrismaClient } from "@prisma/client";

import type IEventRepository from "../Interfaces/Repositories/event.repository.interface.js";
import type {
  EventData,
  EventListQuery,
  UpdateEventData,
} from "../Types/event.type.js";

class EventRepository implements IEventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findOrganizerByUserId(userId: string) {
    return this.prisma.organizer.findUnique({
      where: { userId },
      select: { id: true },
    });
  }

  async findById(eventId: string) {
    return this.prisma.event.findUnique({ where: { id: eventId } });
  }

  async create(organizerId: string, data: EventData) {
    return this.prisma.event.create({
      data: {
        organizerId,
        title: data.title,
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        startAt: data.startAt,
        endAt: data.endAt,
        location: data.location,
        ...(data.capacity !== undefined ? { capacity: data.capacity } : {}),
        isPublished: false,
        isArchived: false,
      },
    });
  }

  async update(eventId: string, data: UpdateEventData) {
    return this.prisma.event.update({
      where: { id: eventId },
      data,
    });
  }

  async list(query: EventListQuery) {
    const where: Prisma.EventWhereInput = {
      isPublished: true,
      isArchived: false,
      ...(query.category ? { category: query.category } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: "insensitive" } },
              {
                description: {
                  contains: query.search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    };

    const [events, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return { events, total };
  }

  async findByIdWithOrganizer(eventId: string) {
    return this.prisma.event.findFirst({
      where: {
        id: eventId,
        isArchived: false,
        isPublished: true,
      },
      include: {
        organizer: {
          select: {
            name: true,
            slug: true,
            logoUrl: true,
            bannerUrl: true,
          },
        },
      },
    });
  }
}

export default EventRepository;

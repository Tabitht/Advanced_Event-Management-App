import type { Prisma, PrismaClient } from "@prisma/client";
import { Role } from "@prisma/client";

import type IOrganizerRepository from "../Interfaces/Repositories/organizer.repository.interface.js";
import type {
  OrganizerData,
  UpdateOrganizerData,
} from "../Types/organizer.types.js";

class OrganizerRepository implements IOrganizerRepository {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly transactionClient?: Prisma.TransactionClient
  ) {}

  private get db(): PrismaClient | Prisma.TransactionClient {
    return this.transactionClient ?? this.prisma;
  }

  async transaction<T>(
    callback: (repository: IOrganizerRepository) => Promise<T>
  ): Promise<T> {
    if (this.transactionClient) {
      return callback(this);
    }

    return this.prisma.$transaction(async (transactionClient) => {
      const repository = new OrganizerRepository(
        this.prisma,
        transactionClient
      );
      return callback(repository);
    });
  }

  async findByUserId(userId: string) {
    return this.db.organizer.findUnique({ where: { userId } });
  }

  async findById(organizerId: string) {
    return this.db.organizer.findUnique({ where: { id: organizerId } });
  }

  async findByIdWithUpcomingEvents(organizerId: string) {
    return this.db.organizer.findUnique({
      where: { id: organizerId },
      include: {
        events: {
          where: {
            startAt: { gte: new Date() },
            isArchived: false,
            isPublished: true,
          },
          select: {
            id: true,
            title: true,
            description: true,
            category: true,
            startAt: true,
            endAt: true,
            location: true,
            isPublished: true,
          },
        },
      },
    });
  }

  async findMany() {
    return this.db.organizer.findMany();
  }

  async create(userId: string, data: OrganizerData) {
    return this.db.organizer.create({
      data: {
        userId,
        name: data.name,
        slug: data.name.toLowerCase().replace(/\s+/g, "-"),
        ...(data.bio !== undefined ? { bio: data.bio } : {}),
        ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl } : {}),
        ...(data.bannerUrl !== undefined ? { bannerUrl: data.bannerUrl } : {}),
      },
    });
  }

  async update(organizerId: string, data: UpdateOrganizerData) {
    return this.db.organizer.update({
      where: { id: organizerId },
      data,
    });
  }

  async promoteUserToOrganizer(userId: string): Promise<void> {
    await this.db.user.update({
      where: { id: userId },
      data: { role: Role.ORGANIZER },
    });
  }
}

export default OrganizerRepository;

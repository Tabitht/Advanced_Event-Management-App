/**
 * @module src/types/event.type.ts
 * @description holds the type declaration for the event objects
 */

interface EventData {
  title: string;
  description?: string;
  category?: string;
  startAt: Date;
  endAt: Date;
  location: string;
  capacity?: number;
  isPublished?: boolean;
}

type UpdateEventData = Partial<
  Omit<EventData, "isPublished"> & {
    isPublished?: boolean;
    isArchived?: boolean;
  }
>;

interface EventListQuery {
  page: number;
  limit: number;
  category?: string;
  search?: string;
  sortBy: "createdAt" | "startAt";
  sortOrder: "asc" | "desc";
}

export type { EventData, UpdateEventData, EventListQuery };

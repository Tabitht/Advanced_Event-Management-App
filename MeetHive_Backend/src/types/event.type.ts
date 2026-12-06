/**
 * @module src/types/event.type.ts
 * @description holds the type declaration for the event objects
 */

interface EventData {
  title: string;
  descripton?: string;
  category?: string;
  startAt: Date;
  endAt: Date;
  location: string;
  capacity?: number;
  isPublished?: boolean;
}

type UpdateEventData = Partial<EventData>;

export type { EventData, UpdateEventData };

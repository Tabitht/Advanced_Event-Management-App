interface TicketTypeData {
  name: string;
  description?: string;
  price: number;
  quantity: number;
  saleStartsAt?: Date;
  saleEndsAt?: Date;
  isActive?: boolean;
}

type UpdateTicketTypeData = Partial<TicketTypeData>;

export type { TicketTypeData, UpdateTicketTypeData };

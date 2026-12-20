import { z } from "zod";

const TicketTypeSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(2000).optional(),
    price: z.number().int().nonnegative().max(100_000_000),
    quantity: z.number().int().positive().max(100_000),
    saleStartsAt: z.coerce.date().optional(),
    saleEndsAt: z.coerce.date().optional(),
    isActive: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (
      data.saleStartsAt &&
      data.saleEndsAt &&
      data.saleEndsAt <= data.saleStartsAt
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["saleEndsAt"],
        message: "Sale end date must be after sale start date",
      });
    }
  });

const UpdateTicketTypeSchema = TicketTypeSchema.partial();

export { TicketTypeSchema, UpdateTicketTypeSchema };

/**
 * @module src/validationSchemas/purchase.Schema.ts
 * @description Runtime validation for ticket purchases.
 */

import { z } from "zod";

const PurchaseSchema = z
  .object({
    ticketTypeId: z.string().trim().min(1, "Ticket type is required"),

    quantity: z
      .number()
      .int("Quantity must be an integer")
      .min(1, "Quantity must be at least 1")
      .max(10, "You can purchase a maximum of 10 tickets per order"),

    payerEmail: z.email("A valid payer email is required"),

    attendeeEmails: z
      .array(z.email("Invalid attendee email address"))
      .max(10, "You cannot assign more than 10 attendee emails")
      .default([]),
  })
  .superRefine((data, ctx) => {
    if (data.attendeeEmails.length > data.quantity) {
      ctx.addIssue({
        code: "custom",
        path: ["attendeeEmails"],
        message: "Attendee emails cannot exceed ticket quantity",
      });
    }
  });

export type PurchaseTicketInput = z.infer<typeof PurchaseSchema>;

export { PurchaseSchema };

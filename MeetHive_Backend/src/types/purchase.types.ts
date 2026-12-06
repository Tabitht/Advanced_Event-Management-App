/**
 * @module src/types/purchase.types.ts
 * @description Types for ticket purchase operations.
 */

import type { PurchaseTicketInput } from "../ValidationSchemas/purchase.Schema.js";

interface InitializeTicketPurchaseInput extends PurchaseTicketInput {
  userId: string;
  eventId: string;
}

export type { PurchaseTicketInput, InitializeTicketPurchaseInput };

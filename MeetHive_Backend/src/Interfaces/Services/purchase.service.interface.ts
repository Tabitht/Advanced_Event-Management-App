import type { InitializeTicketPurchaseInput } from "../../Types/purchase.types.js";

interface IPurchaseService {
  initializeTicketPurchase(input: InitializeTicketPurchaseInput): Promise<{
    result: {
      authorizationUrl: string;
      accessCode: string;
      reference: string;
    };
    success: boolean;
    message: string;
  }>;
}

export default IPurchaseService;

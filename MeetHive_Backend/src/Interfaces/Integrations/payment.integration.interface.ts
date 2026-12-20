import type {
  InitializePaymentPayload,
  PaystackVerificationData,
} from "../../Types/payment.types.js";

interface IPaymentIntegration {
  initialize(payload: InitializePaymentPayload): Promise<{
    authorizationUrl: string;
    accessCode: string;
    reference: string;
  }>;

  verify(reference: string): Promise<PaystackVerificationData>;

  verifyWebhookSignature(body: Buffer, signature: string): boolean;
}

export default IPaymentIntegration;

interface IPaymentService {
  initializeOrderPayment(params: {
    paymentId: string;
    email: string;
  }): Promise<{
    authorizationUrl: string;
    accessCode: string;
    reference: string;
  }>;

  handlePaystackWebhook(payload: unknown): Promise<void>;

  reconcilePayment(reference: string, userId: string): Promise<void>;

  verifyWebhookSignature(body: Buffer, signature: string): boolean;
}

export default IPaymentService;

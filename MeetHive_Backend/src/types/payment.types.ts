/**
 * @module src/types/payment.types.ts
 * @description holds the types declaration for the payment objects
 */

interface InitializePaymentPayload {
  email: string;
  amount: number; // in kobo
  reference: string;
  currency?: string; // default is NGN
}

interface PaystackInitResponse {
  status: true;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

interface PaystackErrorResponse {
  message?: string;
  status?: boolean;
}

interface PaystackVerificationData {
  status: string;
  reference: string;
  amount: number;
  currency: string;
}

export type {
  InitializePaymentPayload,
  PaystackInitResponse,
  PaystackErrorResponse,
  PaystackVerificationData,
};

/**
 * @module src/Utils/paystack.ts
 * @description Utilities for initializing Paystack transactions.
 */

import type {
  InitializePaymentPayload,
  PaystackInitResponse,
} from "../Types/payment.types.js";

import HttpError from "./httpError.js";

const PAYSTACK_INITIALIZE_URL =
  "https://api.paystack.co/transaction/initialize";

const PAYSTACK_TIMEOUT_MS = 20_000;

const isPaystackInitResponse = (
  value: unknown
): value is PaystackInitResponse => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (!("status" in value) || value.status !== true) {
    return false;
  }

  if (!("data" in value)) {
    return false;
  }

  const data = value.data;

  if (typeof data !== "object" || data === null) {
    return false;
  }

  return (
    "authorization_url" in data &&
    typeof data.authorization_url === "string" &&
    data.authorization_url.length > 0 &&
    "access_code" in data &&
    typeof data.access_code === "string" &&
    data.access_code.length > 0 &&
    "reference" in data &&
    typeof data.reference === "string" &&
    data.reference.length > 0
  );
};

const getPaystackErrorMessage = (value: unknown): string | undefined => {
  if (
    typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string"
  ) {
    return value.message;
  }

  return undefined;
};

/**
 * Initializes a Paystack transaction.
 *
 * Network failures and timeouts are propagated without changing the
 * database payment status. The caller must not assume that Paystack
 * failed to create a transaction merely because the response was lost.
 */
const initializePaystack = async (
  payload: InitializePaymentPayload
): Promise<{
  authorizationUrl: string;
  accessCode: string;
  reference: string;
}> => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    throw new HttpError(500, "Payment provider is not configured");
  }

  if (!Number.isSafeInteger(payload.amount) || payload.amount <= 0) {
    throw new HttpError(400, "Invalid payment amount");
  }

  if (!payload.email.trim()) {
    throw new HttpError(400, "A valid payer email is required");
  }

  if (!payload.reference.trim()) {
    throw new HttpError(400, "Payment reference is required");
  }

  const controller = new AbortController();

  const timeout = setTimeout(() => controller.abort(), PAYSTACK_TIMEOUT_MS);

  try {
    const response = await fetch(PAYSTACK_INITIALIZE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secretKey}`,
      },
      body: JSON.stringify({
        email: payload.email,
        amount: payload.amount,
        reference: payload.reference,
        currency: payload.currency ?? "NGN",
      }),
      signal: controller.signal,
    });

    let responseBody: unknown;

    try {
      responseBody = await response.json();
    } catch {
      throw new HttpError(502, "Payment provider returned an invalid response");
    }

    if (!response.ok) {
      const message = getPaystackErrorMessage(responseBody);

      throw new HttpError(
        502,
        message ?? "Payment provider rejected the initialization request"
      );
    }

    if (!isPaystackInitResponse(responseBody)) {
      throw new HttpError(
        502,
        "Payment provider returned an unexpected response"
      );
    }

    return {
      authorizationUrl: responseBody.data.authorization_url,
      accessCode: responseBody.data.access_code,
      reference: responseBody.data.reference,
    };
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new HttpError(
        504,
        "Payment initialization timed out. Payment status may be uncertain."
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

type PaystackVerificationData = {
  status: string;
  reference: string;
  amount: number;
  currency: string;
};

const isPaystackVerificationResponse = (
  value: unknown
): value is {
  status: true;
  data: PaystackVerificationData;
} => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (!("status" in value) || value.status !== true || !("data" in value)) {
    return false;
  }

  const data = value.data;

  if (typeof data !== "object" || data === null) {
    return false;
  }

  return (
    "status" in data &&
    typeof data.status === "string" &&
    "reference" in data &&
    typeof data.reference === "string" &&
    "amount" in data &&
    typeof data.amount === "number" &&
    Number.isSafeInteger(data.amount) &&
    "currency" in data &&
    typeof data.currency === "string"
  );
};

const verifyPaystackTransaction = async (
  reference: string
): Promise<PaystackVerificationData> => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    throw new HttpError(500, "Payment provider is not configured");
  }

  if (!reference.trim()) {
    throw new HttpError(400, "Payment reference is required");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PAYSTACK_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          Accept: "application/json",
        },
        signal: controller.signal,
      }
    );

    let body: unknown;

    try {
      body = await response.json();
    } catch {
      throw new HttpError(502, "Invalid response from payment provider");
    }

    if (!response.ok || !isPaystackVerificationResponse(body)) {
      throw new HttpError(502, "Unable to verify payment with Paystack");
    }

    return body.data;
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new HttpError(504, "Payment verification timed out");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

export { initializePaystack, verifyPaystackTransaction };

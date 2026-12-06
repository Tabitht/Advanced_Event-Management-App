import crypto from "node:crypto";
import HttpError from "./httpError.js";

const verifyPaystackSignature = (body: Buffer, signature: string): boolean => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    throw new HttpError(500, "Payment provider is not configured");
  }

  if (!/^[a-fA-F0-9]{128}$/.test(signature)) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha512", secretKey)
    .update(body)
    .digest();

  const receivedSignature = Buffer.from(signature, "hex");

  return crypto.timingSafeEqual(expectedSignature, receivedSignature);
};

export { verifyPaystackSignature };

/**
 * @module src/Utils/emails.ts
 * @description Utility functions for building email payloads.
 *
 */

import { env } from "../Config/env.js";

import type { EmailPayload } from "../Interfaces/Utils/emailPayload.interface.js";

const buildEmailUrl = (path: string, token: string): string => {
  const url = new URL(path, env.FRONTEND_URL);

  url.searchParams.set("token", token);

  return url.toString();
};

const formatDuration = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds} seconds`;
  }

  if (seconds % 86400 === 0) {
    const days = seconds / 86400;
    return `${days} ${days === 1 ? "day" : "days"}`;
  }

  if (seconds % 3600 === 0) {
    const hours = seconds / 3600;
    return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  }

  if (seconds % 60 === 0) {
    const minutes = seconds / 60;
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  }

  return `${Math.ceil(seconds / 60)} minutes`;
};

export const buildVerificationEmail = (token: string): EmailPayload => {
  if (typeof token !== "string" || token.length === 0) {
    throw new TypeError("A verification token is required.");
  }

  const verificationUrl = buildEmailUrl("/verify-email", token);

  const expiry = formatDuration(env.VERIFICATION_TOKEN_EXPIRES_AT);

  return {
    subject: "Verify your MeetHive email address",

    html: `
      <div>
        <h2>Verify your email address</h2>
        <p>
          Thank you for creating a MeetHive account.
          Please verify your email address using the link below.
        </p>
        <p>
          <a href="${verificationUrl}">
            Verify email address
          </a>
        </p>
        <p>
          This link expires in ${expiry}.
        </p>
        <p>
          If you did not create a MeetHive account,
          you can ignore this email.
        </p>
      </div>
    `,

    text: `
Verify your email address

Thank you for creating a MeetHive account.

Use the following link to verify your email address:

${verificationUrl}

This link expires in ${expiry}.

If you did not create a MeetHive account, you can ignore this email.
    `.trim(),
  };
};

export const buildPasswordResetEmail = (token: string): EmailPayload => {
  if (typeof token !== "string" || token.length === 0) {
    throw new TypeError("A password reset token is required.");
  }

  const resetUrl = buildEmailUrl("/reset-password", token);

  const expiry = formatDuration(env.RESET_PASSWORD_TOKEN_EXPIRES_IN);

  return {
    subject: "Reset your MeetHive password",

    html: `
      <div>
        <h2>Password reset request</h2>
        <p>
          We received a request to reset your MeetHive password.
        </p>
        <p>
          <a href="${resetUrl}">
            Reset password
          </a>
        </p>
        <p>
          This link expires in ${expiry}.
        </p>
        <p>
          If you did not request a password reset,
          you can ignore this email.
        </p>
      </div>
    `,

    text: `
Password reset request

We received a request to reset your MeetHive password.

Use the following link to reset your password:

${resetUrl}

This link expires in ${expiry}.

If you did not request a password reset, you can ignore this email.
    `.trim(),
  };
};

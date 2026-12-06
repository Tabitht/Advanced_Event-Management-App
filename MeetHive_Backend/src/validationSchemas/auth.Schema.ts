/**
 * @module src/validationSchemas/auth.Schema.ts
 * @description Validation schemas for authentication requests.
 */

import * as z from "zod";

/**
 * Shared password validation.
 *
 * Used during registration and password reset to ensure
 * consistent password requirements.
 */
const PasswordSchema = z
  .string()
  .min(8, { error: "Password must be at least 8 characters long" })
  .max(128, { error: "Password must not be more than 128 characters" })
  .regex(/[0-9]/, {
    error: "Password must contain at least one number",
  })
  .regex(/[\W_]/, {
    error: "Password must contain at least one special character",
  });

/**
 * Validation schema for user registration.
 */
const RegistrationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: "Name must be at least 2 characters long" })
    .max(100, { error: "Name must not be more than 100 characters" }),

  email: z.email({ error: "Invalid email address" }).trim().toLowerCase(),

  password: PasswordSchema,
});

/**
 * Validation schema for user login.
 */
const LoginSchema = z.object({
  email: z.email({ error: "Invalid email format" }).trim().toLowerCase(),

  password: z
    .string()
    .min(8, { error: "Password must be at least 8 characters long" })
    .max(128, { error: "Password must not be more than 128 characters" }),
});

/**
 * Validation schema for email verification.
 */
const VerifyEmailSchema = z.object({
  token: z.string().trim().min(1, {
    error: "Verification token is required",
  }),
});

/**
 * Validation schema for resending email verification.
 */
const ResendVerificationEmailSchema = z.object({
  email: z.email({ error: "Invalid email address" }).trim().toLowerCase(),
});

/**
 * Validation schema for requesting a password reset.
 */
const RequestPasswordResetSchema = z.object({
  email: z.email({ error: "Invalid email address" }).trim().toLowerCase(),
});

/**
 * Validation schema for confirming a password reset.
 */
const ResetPasswordSchema = z.object({
  token: z.string().trim().min(1, {
    error: "Password reset token is required",
  }),

  password: PasswordSchema,
});

export {
  RegistrationSchema,
  LoginSchema,
  VerifyEmailSchema,
  ResendVerificationEmailSchema,
  RequestPasswordResetSchema,
  ResetPasswordSchema,
};

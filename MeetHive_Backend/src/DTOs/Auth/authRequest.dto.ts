/**
 * @module src/DTOs/Auth/authRequest.dto.ts
 * @description Data transfer objects for authentication requests.
 */

import type { z } from "zod";

import {
  LoginSchema,
  RegistrationSchema,
} from "../../ValidationSchemas/auth.Schema.js";

/**
 * Registration input.
 */
export type RegisterDto = z.infer<typeof RegistrationSchema> & {
  /**
   * Internal storage URL.
   *
   * This property is populated by the application after a successful
   * image upload. It is never accepted directly from the client.
   */
  avatarUrl?: string;
};

/**
 * Login input.
 */
export type LoginDto = z.infer<typeof LoginSchema>;

/**
 * Email verification input.
 */
export interface VerifyEmailDto {
  token: string;
}

/**
 * Request a new email verification link.
 */
export interface ResendVerificationEmailDto {
  email: string;
}

/**
 * Request a password reset email.
 */
export interface RequestPasswordResetDto {
  email: string;
}

/**
 * Complete a password reset.
 */
export interface ResetPasswordDto {
  token: string;
  password: string;
}

/**
 * Metadata associated with an authentication request.
 *
 * Useful for refresh-token tracking and security auditing.
 */
export interface AuthRequestMetadata {
  ip?: string | null;
  userAgent?: string | null;
}

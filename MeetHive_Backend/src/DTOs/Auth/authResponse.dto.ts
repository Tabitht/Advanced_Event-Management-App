/**
 * @module src/DTOs/Auth/authResponse.dto.ts
 * @description Data transfer objects for authentication responses.
 */

/**
 * Safe user information exposed by authentication operations.
 *
 * Deliberately excludes password hashes and internal database fields.
 */
export interface AuthUserDto {
  id: string;
  name: string | null;
  email: string;
  role: "USER" | "ORGANIZER" | "ADMIN";
  avatarUrl: string | null;
  isEmailVerified: boolean;
}

/**
 * Successful service operation response.
 *
 * Follows the existing application response convention.
 */
export interface AuthServiceResponse<T> {
  success: true;
  message: string;
  result: T;
}

/**
 * Result returned after registration.
 */
export interface RegistrationResult {
  user: AuthUserDto;
}

/**
 * Result returned after successful email verification.
 */
export interface EmailVerificationResult {
  user: AuthUserDto;
}

/**
 * Internal authentication session result.
 *
 * The refresh token is intended for the controller to place
 * in an HttpOnly cookie. It must not be returned in JSON.
 */
export interface AuthSessionResult {
  user: AuthUserDto;
  accessToken: string;
  refreshToken: string;
}

/**
 * Result returned after logout or other operations
 * that do not need to return resource data.
 */
export interface AuthOperationResult {
  completed: true;
}

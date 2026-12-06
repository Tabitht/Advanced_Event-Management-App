/**
 * @module src/Interfaces/Services/auth.service.interface.ts
 * @description Contract for authentication business operations.
 */

import type {
  RegisterDto,
  LoginDto,
  VerifyEmailDto,
  ResendVerificationEmailDto,
  RequestPasswordResetDto,
  ResetPasswordDto,
  AuthRequestMetadata,
} from "../../DTOs/Auth/authRequest.dto.js";

import type {
  AuthServiceResponse,
  RegistrationResult,
  EmailVerificationResult,
  AuthSessionResult,
  AuthOperationResult,
} from "../../DTOs/Auth/authResponse.dto.js";

interface IAuthService {
  /**
   * Registers a new user.
   *
   * User creation, token creation, and outbox persistence
   * must happen in one database transaction.
   */
  register(data: RegisterDto): Promise<AuthServiceResponse<RegistrationResult>>;

  /**
   * Verifies a user's email address using a verification token.
   */
  verifyEmail(
    data: VerifyEmailDto
  ): Promise<AuthServiceResponse<EmailVerificationResult>>;

  /**
   * Requests another email verification link.
   */
  resendVerificationEmail(
    data: ResendVerificationEmailDto
  ): Promise<AuthServiceResponse<AuthOperationResult>>;

  /**
   * Authenticates a user and creates an authentication session.
   */
  login(
    data: LoginDto,
    metadata?: AuthRequestMetadata
  ): Promise<AuthServiceResponse<AuthSessionResult>>;

  /**
   * Exchanges a valid refresh token for a new session.
   */
  refresh(
    refreshToken: string,
    metadata?: AuthRequestMetadata
  ): Promise<AuthServiceResponse<AuthSessionResult>>;

  /**
   * Logs out the current session by revoking its refresh token.
   */
  logout(
    refreshToken?: string
  ): Promise<AuthServiceResponse<AuthOperationResult>>;

  /**
   * Revokes all active refresh tokens belonging to a user.
   *
   * Useful for logout from all devices and account security.
   */
  logoutAll(userId: string): Promise<AuthServiceResponse<AuthOperationResult>>;

  /**
   * Requests a password reset email.
   *
   * Must avoid revealing whether an email address
   * belongs to an existing account.
   */
  requestPasswordReset(
    data: RequestPasswordResetDto
  ): Promise<AuthServiceResponse<AuthOperationResult>>;

  /**
   * Resets a user's password using a valid reset token.
   *
   * Existing refresh sessions must be revoked after
   * a successful password reset.
   */
  resetPassword(
    data: ResetPasswordDto
  ): Promise<AuthServiceResponse<AuthOperationResult>>;
}

export default IAuthService;

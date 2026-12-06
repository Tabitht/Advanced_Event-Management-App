/**
 * @module src/Services/auth.service.ts
 * @description Authentication business logic and session management.
 */

import { randomUUID } from "node:crypto";

import { OutboxEmailType } from "@prisma/client";

import type IAuthRepository from "../Interfaces/Repositories/auth.repository.interface.js";
import type IAuthService from "../Interfaces/Services/auth.service.interface.js";

import type {
  RegisterDto,
  LoginDto,
  VerifyEmailDto,
  ResendVerificationEmailDto,
  RequestPasswordResetDto,
  ResetPasswordDto,
  AuthRequestMetadata,
} from "../DTOs/Auth/authRequest.dto.js";

import type {
  AuthUserDto,
  AuthServiceResponse,
  RegistrationResult,
  EmailVerificationResult,
  AuthSessionResult,
  AuthOperationResult,
} from "../DTOs/Auth/authResponse.dto.js";

import { env } from "../Config/env.js";
import logger from "../Config/logger.js";

import HttpError from "../Utils/httpError.js";

import { hashPassword, verifyPassword } from "../Utils/passwordHash.js";

import {
  generateToken,
  generateTokenFamilyId,
  hashToken,
} from "../Utils/refreshTokens.js";

import { generateAccessToken } from "../Utils/jwt.js";

import { encryptEmailPayload } from "../Utils/emailPayloadEncryption.js";

import {
  buildVerificationEmail,
  buildPasswordResetEmail,
} from "../Utils/emails.js";

// CONSTANTS

const VERIFICATION_EMAIL_RESPONSE =
  "If an eligible account exists, a verification email will be sent.";

const PASSWORD_RESET_RESPONSE =
  "If an eligible account exists, a password reset email will be sent.";

const EMAIL_VERIFICATION_REQUIRED =
  "Please verify your email address before logging in.";

const INVALID_CREDENTIALS = "Invalid email or password.";

const INVALID_REFRESH_TOKEN = "Invalid or expired refresh token.";

const INVALID_VERIFICATION_TOKEN = "Invalid or expired verification token.";

const INVALID_RESET_TOKEN = "Invalid or expired password reset token.";

// INTERNAL TYPES

interface CreatedSession {
  user: AuthUserDto;
  accessToken: string;
  refreshToken: string;
}

class RefreshRotationConflict extends Error {
  constructor() {
    super("Refresh token rotation conflict.");
    this.name = "RefreshRotationConflict";
  }
}

// HELPERS

/**
 * Converts a database user into a safe authentication response.
 *
 * Password hashes and internal account fields are never exposed.
 */
const toAuthUserDto = (user: {
  id: string;
  name: string | null;
  email: string;
  role: "USER" | "ORGANIZER" | "ADMIN";
  avatarUrl: string | null;
  isEmailVerified: boolean;
}): AuthUserDto => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatarUrl: user.avatarUrl,
  isEmailVerified: user.isEmailVerified,
});

/**
 * Calculates an expiration date using a duration in seconds.
 */
const getExpirationDate = (durationInSeconds: number): Date => {
  return new Date(Date.now() + durationInSeconds * 1000);
};

/**
 * Ensures passwords supplied to password-reset operations
 * follow the same complexity requirements as registration.
 */
const assertPasswordPolicy = (password: string): void => {
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128 ||
    !/[0-9]/.test(password) ||
    !/[\W_]/.test(password)
  ) {
    throw new HttpError(
      400,
      "Password must be 8–128 characters and contain at least one number and one special character."
    );
  }
};

/**
 * Creates an encrypted email outbox record.
 *
 * This helper must only be called using a transaction-scoped repository
 * when it is part of a larger authentication operation.
 */
const createEmailOutboxRecord = async (
  repository: IAuthRepository,
  recipient: string,
  type: OutboxEmailType,
  token: string
): Promise<void> => {
  const payload =
    type === OutboxEmailType.VERIFY_EMAIL
      ? buildVerificationEmail(token)
      : buildPasswordResetEmail(token);

  await repository.createOutboxEmail({
    deduplicationKey: randomUUID(),
    recipient,
    type,
    encryptedPayload: encryptEmailPayload(payload),
  });
};

/**
 * Creates a safe authentication session.
 */
const createSession = (
  user: {
    id: string;
    name: string | null;
    email: string;
    role: "USER" | "ORGANIZER" | "ADMIN";
    avatarUrl: string | null;
    isEmailVerified: boolean;
  },
  refreshToken: string
): CreatedSession => ({
  user: toAuthUserDto(user),
  accessToken: generateAccessToken({
    id: user.id,
    role: user.role,
  }),
  refreshToken,
});

/**
 * Checks whether a Prisma error represents a unique constraint violation.
 *
 * The repository may surface Prisma errors during concurrent registration.
 */
const isUniqueConstraintError = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
};

// AUTHENTICATION SERVICE

class AuthService implements IAuthService {
  constructor(private readonly authRepository: IAuthRepository) {}

  // REGISTRATION

  /**
   * Registers a new user and queues their verification email.
   *
   * User creation, verification-token creation, and outbox persistence
   * happen in one transaction.
   */
  async register(
    data: RegisterDto
  ): Promise<AuthServiceResponse<RegistrationResult>> {
    try {
      const email = data.email.trim().toLowerCase();

      const existingUser = await this.authRepository.findUserByEmail(email);

      if (existingUser) {
        throw new HttpError(
          409,
          "An account with this email address already exists."
        );
      }

      const hashedPassword = await hashPassword(data.password);

      const verificationToken = generateToken();

      const hashedVerificationToken = hashToken(verificationToken);

      const user = await this.authRepository.transaction(async (repository) => {
        const user = await repository.createUser({
          name: data.name.trim(),
          email,
          hashedPassword,
          ...(data.avatarUrl ? { avatarUrl: data.avatarUrl } : {}),
        });

        await repository.createVerificationToken({
          userId: user.id,
          hashedToken: hashedVerificationToken,
          expiresAt: getExpirationDate(env.VERIFICATION_TOKEN_EXPIRES_AT),
        });

        await createEmailOutboxRecord(
          repository,
          user.email,
          OutboxEmailType.VERIFY_EMAIL,
          verificationToken
        );

        return user;
      });

      logger.info(
        {
          event: "auth.registration.completed",
          userId: user.id,
        },
        "User registration completed and verification email queued."
      );

      return {
        success: true,
        message:
          "Your account has been created. Please check your email to verify your account.",
        result: {
          user: toAuthUserDto(user),
        },
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new HttpError(
          409,
          "An account with this email address already exists."
        );
      }

      if (!(error instanceof HttpError)) {
        logger.error(
          {
            event: "auth.registration.failed",
            errorName: error instanceof Error ? error.name : "UnknownError",
          },
          "User registration failed."
        );
      }

      throw error;
    }
  }

  // EMAIL VERIFICATION

  /**
   * Verifies a user's email address.
   */
  async verifyEmail(
    data: VerifyEmailDto
  ): Promise<AuthServiceResponse<EmailVerificationResult>> {
    const hashedToken = hashToken(data.token);
    const now = new Date();

    const verificationRecord =
      await this.authRepository.findVerificationToken(hashedToken);

    if (
      !verificationRecord ||
      verificationRecord.used ||
      verificationRecord.expiresAt <= now ||
      verificationRecord.user.isDeleted
    ) {
      throw new HttpError(400, INVALID_VERIFICATION_TOKEN);
    }

    if (verificationRecord.user.isEmailVerified) {
      throw new HttpError(400, "This email address has already been verified.");
    }

    const verifiedUser = await this.authRepository.transaction(
      async (repository) => {
        const consumed = await repository.consumeVerificationToken(
          hashedToken,
          now
        );

        if (consumed.count !== 1) {
          throw new HttpError(400, INVALID_VERIFICATION_TOKEN);
        }

        return repository.markUserEmailVerified(verificationRecord.userId);
      }
    );

    logger.info(
      {
        event: "auth.email_verification.completed",
        userId: verifiedUser.id,
      },
      "User email address verified."
    );

    return {
      success: true,
      message: "Your email address has been verified successfully.",
      result: {
        user: toAuthUserDto(verifiedUser),
      },
    };
  }

  /**
   * Requests a new verification email.
   *
   * The response is deliberately generic to prevent account enumeration.
   */
  async resendVerificationEmail(
    data: ResendVerificationEmailDto
  ): Promise<AuthServiceResponse<AuthOperationResult>> {
    const email = data.email.trim().toLowerCase();

    const user = await this.authRepository.findUserByEmail(email);

    if (!user || user.isDeleted || user.isEmailVerified) {
      return {
        success: true,
        message: VERIFICATION_EMAIL_RESPONSE,
        result: {
          completed: true,
        },
      };
    }

    const verificationToken = generateToken();
    const hashedVerificationToken = hashToken(verificationToken);

    await this.authRepository.transaction(async (repository) => {
      const currentUser = await repository.findUserById(user.id);

      if (
        !currentUser ||
        currentUser.isDeleted ||
        currentUser.isEmailVerified
      ) {
        return;
      }

      await repository.invalidateUnusedVerificationTokens(user.id);

      await repository.createVerificationToken({
        userId: user.id,
        hashedToken: hashedVerificationToken,
        expiresAt: getExpirationDate(env.VERIFICATION_TOKEN_EXPIRES_AT),
      });

      await createEmailOutboxRecord(
        repository,
        currentUser.email,
        OutboxEmailType.VERIFY_EMAIL,
        verificationToken
      );
    });

    logger.info(
      {
        event: "auth.verification_email.requested",
        userId: user.id,
      },
      "Verification email request processed."
    );

    return {
      success: true,
      message: VERIFICATION_EMAIL_RESPONSE,
      result: {
        completed: true,
      },
    };
  }

  // LOGIN

  /**
   * Authenticates a user and creates a refresh-token session.
   */
  async login(
    data: LoginDto,
    metadata?: AuthRequestMetadata
  ): Promise<AuthServiceResponse<AuthSessionResult>> {
    const email = data.email.trim().toLowerCase();

    const user = await this.authRepository.findUserByEmail(email);

    if (!user || user.isDeleted) {
      logger.warn(
        {
          event: "auth.login.failed",
          reason: "invalid_credentials",
        },
        "Authentication attempt failed."
      );

      throw new HttpError(401, INVALID_CREDENTIALS);
    }

    const passwordMatches = await verifyPassword(
      user.hashedPassword,
      data.password
    );

    if (!passwordMatches) {
      logger.warn(
        {
          event: "auth.login.failed",
          reason: "invalid_credentials",
          userId: user.id,
        },
        "Authentication attempt failed."
      );

      throw new HttpError(401, INVALID_CREDENTIALS);
    }

    if (!user.isEmailVerified) {
      throw new HttpError(403, EMAIL_VERIFICATION_REQUIRED);
    }

    const refreshToken = generateToken();
    const tokenFamilyId = generateTokenFamilyId();

    await this.authRepository.createRefreshToken({
      userId: user.id,
      hashedToken: hashToken(refreshToken),
      tokenFamilyId,
      expiresAt: getExpirationDate(env.REFRESH_TOKEN_EXPIRES_IN),
      ip: metadata?.ip ?? null,
      userAgent: metadata?.userAgent ?? null,
    });

    const session = createSession(user, refreshToken);

    logger.info(
      {
        event: "auth.login.completed",
        userId: user.id,
      },
      "User login completed."
    );

    return {
      success: true,
      message: "Login successful.",
      result: session,
    };
  }

  // REFRESH TOKEN ROTATION

  /**
   * Rotates a refresh token.
   *
   * If reuse is detected, the entire token family is revoked.
   *
   * The replacement token is created before the old token is
   * conditionally revoked. If the conditional update loses a race,
   * the transaction rolls back and the family is revoked separately.
   */
  async refresh(
    refreshToken: string,
    metadata?: AuthRequestMetadata
  ): Promise<AuthServiceResponse<AuthSessionResult>> {
    if (typeof refreshToken !== "string" || refreshToken.length === 0) {
      throw new HttpError(401, INVALID_REFRESH_TOKEN);
    }

    const hashedRefreshToken = hashToken(refreshToken);

    const storedToken =
      await this.authRepository.findRefreshToken(hashedRefreshToken);

    if (!storedToken) {
      logger.warn(
        {
          event: "auth.refresh.failed",
          reason: "unknown_token",
        },
        "Refresh-token exchange rejected."
      );

      throw new HttpError(401, INVALID_REFRESH_TOKEN);
    }

    if (storedToken.revoked) {
      await this.authRepository.revokeRefreshTokenFamily(
        storedToken.tokenFamilyId
      );

      logger.warn(
        {
          event: "auth.refresh.reuse_detected",
          userId: storedToken.userId,
          tokenFamilyId: storedToken.tokenFamilyId,
        },
        "Revoked refresh token reuse detected; token family revoked."
      );

      throw new HttpError(401, INVALID_REFRESH_TOKEN);
    }

    const now = new Date();

    if (storedToken.expiresAt <= now) {
      await this.authRepository.revokeRefreshToken(hashedRefreshToken);

      throw new HttpError(401, INVALID_REFRESH_TOKEN);
    }

    if (storedToken.user.isDeleted || !storedToken.user.isEmailVerified) {
      await this.authRepository.revokeRefreshTokenFamily(
        storedToken.tokenFamilyId
      );

      throw new HttpError(401, INVALID_REFRESH_TOKEN);
    }

    const replacementToken = generateToken();
    const hashedReplacementToken = hashToken(replacementToken);

    try {
      const rotation = await this.authRepository.transaction(
        async (repository) => {
          const currentUser = await repository.findUserById(storedToken.userId);

          if (
            !currentUser ||
            currentUser.isDeleted ||
            !currentUser.isEmailVerified
          ) {
            throw new HttpError(401, INVALID_REFRESH_TOKEN);
          }

          const replacement = await repository.createRefreshToken({
            userId: currentUser.id,
            hashedToken: hashedReplacementToken,
            tokenFamilyId: storedToken.tokenFamilyId,
            expiresAt: getExpirationDate(env.REFRESH_TOKEN_EXPIRES_IN),
            ip: metadata?.ip ?? null,
            userAgent: metadata?.userAgent ?? null,
          });

          const revoked = await repository.revokeRefreshTokenWithReplacement(
            hashedRefreshToken,
            replacement.id
          );

          if (revoked.count !== 1) {
            throw new RefreshRotationConflict();
          }

          return {
            user: currentUser,
            replacement,
          };
        }
      );

      const session = createSession(rotation.user, replacementToken);

      logger.info(
        {
          event: "auth.refresh.completed",
          userId: rotation.user.id,
          tokenFamilyId: storedToken.tokenFamilyId,
        },
        "Refresh token successfully rotated."
      );

      return {
        success: true,
        message: "Session refreshed successfully.",
        result: session,
      };
    } catch (error) {
      if (error instanceof RefreshRotationConflict) {
        // This must happen outside the failed transaction.
        // Otherwise, throwing would roll back the family revocation.
        await this.authRepository.revokeRefreshTokenFamily(
          storedToken.tokenFamilyId
        );

        logger.warn(
          {
            event: "auth.refresh.reuse_detected",
            userId: storedToken.userId,
            tokenFamilyId: storedToken.tokenFamilyId,
          },
          "Concurrent refresh-token reuse detected; token family revoked."
        );

        throw new HttpError(401, INVALID_REFRESH_TOKEN);
      }

      throw error;
    }
  }

  // LOGOUT

  /**
   * Revokes the current refresh token.
   *
   * Repeated logout requests are safe and idempotent.
   */
  async logout(
    refreshToken?: string
  ): Promise<AuthServiceResponse<AuthOperationResult>> {
    if (refreshToken) {
      await this.authRepository.revokeRefreshToken(hashToken(refreshToken));
    }

    logger.info(
      {
        event: "auth.logout.completed",
      },
      "Logout operation completed."
    );

    return {
      success: true,
      message: "Logout successful.",
      result: {
        completed: true,
      },
    };
  }

  /**
   * Revokes all active refresh tokens belonging to a user.
   */
  async logoutAll(
    userId: string
  ): Promise<AuthServiceResponse<AuthOperationResult>> {
    if (!userId || typeof userId !== "string") {
      throw new HttpError(400, "A valid user ID is required.");
    }

    await this.authRepository.revokeAllRefreshTokens(userId);

    logger.info(
      {
        event: "auth.logout_all.completed",
        userId,
      },
      "All active user sessions revoked."
    );

    return {
      success: true,
      message: "All active sessions have been logged out.",
      result: {
        completed: true,
      },
    };
  }

  // PASSWORD RESET REQUEST

  /**
   * Requests a password-reset email.
   *
   * The same response is returned whether or not the account exists.
   */
  async requestPasswordReset(
    data: RequestPasswordResetDto
  ): Promise<AuthServiceResponse<AuthOperationResult>> {
    const email = data.email.trim().toLowerCase();

    const user = await this.authRepository.findUserByEmail(email);

    if (!user || user.isDeleted) {
      return {
        success: true,
        message: PASSWORD_RESET_RESPONSE,
        result: {
          completed: true,
        },
      };
    }

    const resetToken = generateToken();
    const hashedResetToken = hashToken(resetToken);

    await this.authRepository.transaction(async (repository) => {
      const currentUser = await repository.findUserById(user.id);

      if (!currentUser || currentUser.isDeleted) {
        return;
      }

      await repository.invalidateUnusedResetTokens(user.id);

      await repository.createResetToken({
        userId: user.id,
        hashedToken: hashedResetToken,
        expiresAt: getExpirationDate(env.RESET_PASSWORD_TOKEN_EXPIRES_IN),
      });

      await createEmailOutboxRecord(
        repository,
        currentUser.email,
        OutboxEmailType.RESET_PASSWORD,
        resetToken
      );
    });

    logger.info(
      {
        event: "auth.password_reset.requested",
        userId: user.id,
      },
      "Password-reset request processed."
    );

    return {
      success: true,
      message: PASSWORD_RESET_RESPONSE,
      result: {
        completed: true,
      },
    };
  }

  // PASSWORD RESET COMPLETION

  /**
   * Resets a password using a valid, unused reset token.
   *
   * Password update, token consumption, invalidation of other reset
   * tokens, and refresh-session revocation are transactional.
   */
  async resetPassword(
    data: ResetPasswordDto
  ): Promise<AuthServiceResponse<AuthOperationResult>> {
    assertPasswordPolicy(data.password);

    const hashedResetToken = hashToken(data.token);

    const now = new Date();

    const resetRecord =
      await this.authRepository.findResetToken(hashedResetToken);

    if (
      !resetRecord ||
      resetRecord.used ||
      resetRecord.expiresAt <= now ||
      resetRecord.user.isDeleted
    ) {
      throw new HttpError(400, INVALID_RESET_TOKEN);
    }

    const hashedPassword = await hashPassword(data.password);

    await this.authRepository.transaction(async (repository) => {
      const consumed = await repository.consumeResetToken(
        hashedResetToken,
        now
      );

      if (consumed.count !== 1) {
        throw new HttpError(400, INVALID_RESET_TOKEN);
      }

      const user = await repository.findUserById(resetRecord.userId);

      if (!user || user.isDeleted) {
        throw new HttpError(400, INVALID_RESET_TOKEN);
      }

      await repository.updateUserPassword(user.id, hashedPassword);

      await repository.invalidateUnusedResetTokens(user.id);

      await repository.revokeAllRefreshTokens(user.id);
    });

    logger.info(
      {
        event: "auth.password_reset.completed",
        userId: resetRecord.userId,
      },
      "User password reset completed; existing sessions revoked."
    );

    return {
      success: true,
      message:
        "Your password has been reset successfully. Please log in again.",
      result: {
        completed: true,
      },
    };
  }
}

export default AuthService;

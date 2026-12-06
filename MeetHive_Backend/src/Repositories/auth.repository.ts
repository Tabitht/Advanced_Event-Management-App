/**
 * @module src/Repositories/auth.repository.ts
 * @description Prisma implementation of the authentication repository.
 */

import type { Prisma, PrismaClient } from "@prisma/client";

import type IAuthRepository from "../Interfaces/Repositories/auth.repository.interface.js";

import type {
  CreateUserData,
  CreateTokenData,
  CreateRefreshTokenData,
  CreateOutboxEmailData,
  VerificationTokenWithUser,
  ResetTokenWithUser,
  RefreshTokenWithUser,
} from "../Interfaces/Repositories/auth.repository.interface.js";

class AuthRepository implements IAuthRepository {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly transactionClient?: Prisma.TransactionClient
  ) {}

  /**
   * Uses the transaction-scoped client when available.
   */
  private get db(): PrismaClient | Prisma.TransactionClient {
    return this.transactionClient ?? this.prisma;
  }

  /**
   * Executes repository operations atomically.
   *
   * Nested calls reuse the existing transaction instead of
   * opening another database transaction.
   */
  async transaction<T>(
    callback: (repository: IAuthRepository) => Promise<T>
  ): Promise<T> {
    if (this.transactionClient) {
      return callback(this);
    }

    return this.prisma.$transaction(async (transactionClient) => {
      const transactionRepository = new AuthRepository(
        this.prisma,
        transactionClient
      );

      return callback(transactionRepository);
    });
  }

  // USER OPERATIONS

  async findUserByEmail(email: string) {
    return this.db.user.findUnique({
      where: { email },
    });
  }

  async findUserById(userId: string) {
    return this.db.user.findUnique({
      where: { id: userId },
    });
  }

  async createUser(data: CreateUserData) {
    return this.db.user.create({
      data,
    });
  }

  async updateUserPassword(userId: string, hashedPassword: string) {
    return this.db.user.update({
      where: { id: userId },
      data: { hashedPassword },
    });
  }

  async markUserEmailVerified(userId: string) {
    return this.db.user.update({
      where: { id: userId },
      data: { isEmailVerified: true },
    });
  }

  // EMAIL VERIFICATION

  async createVerificationToken(data: CreateTokenData) {
    return this.db.verificationToken.create({
      data,
    });
  }

  async findVerificationToken(
    hashedToken: string
  ): Promise<VerificationTokenWithUser | null> {
    return this.db.verificationToken.findUnique({
      where: { hashedToken },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            isEmailVerified: true,
            isDeleted: true,
          },
        },
      },
    });
  }

  /**
   * Atomically consumes an unused, unexpired verification token.
   */
  async consumeVerificationToken(hashedToken: string, now: Date) {
    return this.db.verificationToken.updateMany({
      where: {
        hashedToken,
        used: false,
        expiresAt: {
          gt: now,
        },
      },
      data: {
        used: true,
      },
    });
  }

  /**
   * Invalidates all unused verification tokens belonging to a user.
   *
   * This should be called in the same transaction as creation
   * of the user's replacement verification token.
   */
  async invalidateUnusedVerificationTokens(userId: string) {
    return this.db.verificationToken.updateMany({
      where: {
        userId,
        used: false,
      },
      data: {
        used: true,
      },
    });
  }

  // PASSWORD RESET

  async createResetToken(data: CreateTokenData) {
    return this.db.resetToken.create({
      data,
    });
  }

  async findResetToken(
    hashedToken: string
  ): Promise<ResetTokenWithUser | null> {
    return this.db.resetToken.findUnique({
      where: { hashedToken },
      include: {
        user: {
          select: {
            id: true,
            isDeleted: true,
          },
        },
      },
    });
  }

  /**
   * Atomically consumes an unused, unexpired reset token.
   */
  async consumeResetToken(hashedToken: string, now: Date) {
    return this.db.resetToken.updateMany({
      where: {
        hashedToken,
        used: false,
        expiresAt: {
          gt: now,
        },
      },
      data: {
        used: true,
      },
    });
  }

  /**
   * Invalidates all unused password-reset tokens belonging to a user.
   *
   * This should be called in the same transaction as creation
   * of the user's replacement reset token.
   */
  async invalidateUnusedResetTokens(userId: string) {
    return this.db.resetToken.updateMany({
      where: {
        userId,
        used: false,
      },
      data: {
        used: true,
      },
    });
  }

  // REFRESH TOKEN OPERATIONS

  async createRefreshToken(data: CreateRefreshTokenData) {
    return this.db.refreshToken.create({
      data,
    });
  }

  async findRefreshToken(
    hashedToken: string
  ): Promise<RefreshTokenWithUser | null> {
    return this.db.refreshToken.findUnique({
      where: { hashedToken },
      include: {
        user: {
          select: {
            id: true,
            role: true,
            isEmailVerified: true,
            isDeleted: true,
          },
        },
      },
    });
  }

  /**
   * Revokes a refresh token if it has not already been revoked.
   */
  async revokeRefreshToken(hashedToken: string) {
    return this.db.refreshToken.updateMany({
      where: {
        hashedToken,
        revoked: false,
      },
      data: {
        revoked: true,
      },
    });
  }

  /**
   * Revokes an active token and records its replacement ID.
   *
   * The replacement must be created in the same transaction.
   */
  async revokeRefreshTokenWithReplacement(
    hashedToken: string,
    replacementId: string
  ) {
    return this.db.refreshToken.updateMany({
      where: {
        hashedToken,
        revoked: false,
      },
      data: {
        revoked: true,
        replacedBy: replacementId,
      },
    });
  }

  /**
   * Revokes every active token belonging to a token family.
   *
   * Used when refresh-token reuse is detected.
   */
  async revokeRefreshTokenFamily(tokenFamilyId: string) {
    return this.db.refreshToken.updateMany({
      where: {
        tokenFamilyId,
        revoked: false,
      },
      data: {
        revoked: true,
      },
    });
  }

  /**
   * Revokes all active refresh tokens belonging to a user.
   */
  async revokeAllRefreshTokens(userId: string) {
    return this.db.refreshToken.updateMany({
      where: {
        userId,
        revoked: false,
      },
      data: {
        revoked: true,
      },
    });
  }

  // EMAIL OUTBOX

  /**
   * Persists an encrypted email job.
   *
   * This should be called inside the same transaction as the
   * operation that creates the associated email token.
   */
  async createOutboxEmail(data: CreateOutboxEmailData) {
    return this.db.outboxEmail.create({
      data,
    });
  }
}

export default AuthRepository;

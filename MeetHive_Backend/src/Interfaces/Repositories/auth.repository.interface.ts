/**
 * @module src/Interfaces/Repositories/auth.repository.interface.ts
 * @description Contract and shared types for authentication persistence.
 */

import type {
  Prisma,
  User,
  VerificationToken,
  ResetToken,
  RefreshToken,
  OutboxEmail,
  OutboxEmailType,
} from "@prisma/client";

// INPUT TYPES

export type CreateUserData = {
  name?: string | null;
  email: string;
  hashedPassword: string;
  avatarUrl?: string | null;
};

export type CreateTokenData = {
  userId: string;
  hashedToken: string;
  expiresAt: Date;
};

export type CreateRefreshTokenData = CreateTokenData & {
  tokenFamilyId: string;
  ip?: string | null;
  userAgent?: string | null;
};

export type CreateOutboxEmailData = {
  deduplicationKey: string;
  recipient: string;
  type: OutboxEmailType;
  encryptedPayload: string;
  maxAttempts?: number;
  availableAt?: Date;
};

// QUERY RESULT TYPES

export type VerificationTokenWithUser = Prisma.VerificationTokenGetPayload<{
  include: {
    user: {
      select: {
        id: true;
        email: true;
        isEmailVerified: true;
        isDeleted: true;
      };
    };
  };
}>;

export type ResetTokenWithUser = Prisma.ResetTokenGetPayload<{
  include: {
    user: {
      select: {
        id: true;
        isDeleted: true;
      };
    };
  };
}>;

export type RefreshTokenWithUser = Prisma.RefreshTokenGetPayload<{
  include: {
    user: {
      select: {
        id: true;
        role: true;
        isEmailVerified: true;
        isDeleted: true;
      };
    };
  };
}>;

// REPOSITORY CONTRACT

interface IAuthRepository {
  /**
   * Runs repository operations inside a database transaction.
   */
  transaction<T>(
    callback: (repository: IAuthRepository) => Promise<T>
  ): Promise<T>;

  // USER OPERATIONS

  findUserByEmail(email: string): Promise<User | null>;

  findUserById(userId: string): Promise<User | null>;

  createUser(data: CreateUserData): Promise<User>;

  updateUserPassword(userId: string, hashedPassword: string): Promise<User>;

  markUserEmailVerified(userId: string): Promise<User>;

  // EMAIL VERIFICATION

  createVerificationToken(data: CreateTokenData): Promise<VerificationToken>;

  findVerificationToken(
    hashedToken: string
  ): Promise<VerificationTokenWithUser | null>;

  consumeVerificationToken(
    hashedToken: string,
    now: Date
  ): Promise<Prisma.BatchPayload>;

  invalidateUnusedVerificationTokens(
    userId: string
  ): Promise<Prisma.BatchPayload>;

  // PASSWORD RESET

  createResetToken(data: CreateTokenData): Promise<ResetToken>;

  findResetToken(hashedToken: string): Promise<ResetTokenWithUser | null>;

  consumeResetToken(
    hashedToken: string,
    now: Date
  ): Promise<Prisma.BatchPayload>;

  invalidateUnusedResetTokens(userId: string): Promise<Prisma.BatchPayload>;

  // REFRESH TOKENS

  createRefreshToken(data: CreateRefreshTokenData): Promise<RefreshToken>;

  findRefreshToken(hashedToken: string): Promise<RefreshTokenWithUser | null>;

  revokeRefreshToken(hashedToken: string): Promise<Prisma.BatchPayload>;

  revokeRefreshTokenWithReplacement(
    hashedToken: string,
    replacementId: string
  ): Promise<Prisma.BatchPayload>;

  revokeRefreshTokenFamily(tokenFamilyId: string): Promise<Prisma.BatchPayload>;

  revokeAllRefreshTokens(userId: string): Promise<Prisma.BatchPayload>;

  // EMAIL OUTBOX

  createOutboxEmail(data: CreateOutboxEmailData): Promise<OutboxEmail>;
}

export default IAuthRepository;

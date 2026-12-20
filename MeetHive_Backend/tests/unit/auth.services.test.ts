import { describe, expect, it, vi } from "vitest";
import {
  OutboxEmailStatus,
  OutboxEmailType,
  Role,
  type OutboxEmail,
  type ResetToken,
  type User,
  type VerificationToken,
} from "@prisma/client";

import AuthService from "../../src/Services/auth.services.js";
import type IAuthRepository from "../../src/Interfaces/Repositories/auth.repository.interface.js";
import type {
  RefreshTokenWithUser,
  ResetTokenWithUser,
  VerificationTokenWithUser,
} from "../../src/Interfaces/Repositories/auth.repository.interface.js";
import HttpError from "../../src/Utils/httpError.js";
import { hashPassword } from "../../src/Utils/passwordHash.js";

class TestAuthRepository implements IAuthRepository {
  transaction = vi.fn<IAuthRepository["transaction"]>();
  findUserByEmail = vi.fn<IAuthRepository["findUserByEmail"]>();
  findUserById = vi.fn<IAuthRepository["findUserById"]>();
  createUser = vi.fn<IAuthRepository["createUser"]>();
  updateUserPassword = vi.fn<IAuthRepository["updateUserPassword"]>();
  markUserEmailVerified = vi.fn<IAuthRepository["markUserEmailVerified"]>();
  createVerificationToken = vi.fn<IAuthRepository["createVerificationToken"]>();
  findVerificationToken = vi.fn<IAuthRepository["findVerificationToken"]>();
  consumeVerificationToken =
    vi.fn<IAuthRepository["consumeVerificationToken"]>();
  invalidateUnusedVerificationTokens =
    vi.fn<IAuthRepository["invalidateUnusedVerificationTokens"]>();
  createResetToken = vi.fn<IAuthRepository["createResetToken"]>();
  findResetToken = vi.fn<IAuthRepository["findResetToken"]>();
  consumeResetToken = vi.fn<IAuthRepository["consumeResetToken"]>();
  invalidateUnusedResetTokens =
    vi.fn<IAuthRepository["invalidateUnusedResetTokens"]>();
  createRefreshToken = vi.fn<IAuthRepository["createRefreshToken"]>();
  findRefreshToken = vi.fn<IAuthRepository["findRefreshToken"]>();
  revokeRefreshToken = vi.fn<IAuthRepository["revokeRefreshToken"]>();
  revokeRefreshTokenWithReplacement =
    vi.fn<IAuthRepository["revokeRefreshTokenWithReplacement"]>();
  revokeRefreshTokenFamily =
    vi.fn<IAuthRepository["revokeRefreshTokenFamily"]>();
  revokeAllRefreshTokens = vi.fn<IAuthRepository["revokeAllRefreshTokens"]>();
  createOutboxEmail = vi.fn<IAuthRepository["createOutboxEmail"]>();
}

const createUser = (overrides: Partial<User> = {}): User => ({
  id: "user-1",
  name: "Test User",
  email: "test@example.com",
  hashedPassword: "hashed-password",
  role: Role.USER,
  avatarUrl: null,
  isEmailVerified: true,
  isDeleted: false,
  deletedAt: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  ...overrides,
});

const createVerificationToken = (): VerificationToken => ({
  id: "verification-1",
  hashedToken: "hashed-verification-token",
  userId: "user-1",
  used: false,
  expiresAt: new Date("2099-01-01T00:00:00.000Z"),
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
});

const createOutboxEmail = (): OutboxEmail => ({
  id: "email-1",
  deduplicationKey: "deduplication-key",
  recipient: "test@example.com",
  type: OutboxEmailType.VERIFY_EMAIL,
  status: OutboxEmailStatus.PENDING,
  encryptedPayload: "encrypted-payload",
  attempts: 0,
  maxAttempts: 5,
  availableAt: new Date("2026-01-01T00:00:00.000Z"),
  lockedAt: null,
  lockToken: null,
  sentAt: null,
  lastError: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
});

const createVerificationTokenWithUser = (): VerificationTokenWithUser => ({
  ...createVerificationToken(),
  user: {
    id: "user-1",
    email: "test@example.com",
    isEmailVerified: false,
    isDeleted: false,
  },
});

const createResetToken = (): ResetToken => ({
  id: "reset-1",
  hashedToken: "hashed-reset-token",
  userId: "user-1",
  expiresAt: new Date("2099-01-01T00:00:00.000Z"),
  used: false,
});

const createResetTokenWithUser = (): ResetTokenWithUser => ({
  ...createResetToken(),
  user: {
    id: "user-1",
    isDeleted: false,
  },
});

const createRevokedRefreshToken = (): RefreshTokenWithUser => ({
  id: "refresh-1",
  hashedToken: "hashed-refresh-token",
  userId: "user-1",
  tokenFamilyId: "family-1",
  issuedAt: new Date("2026-01-01T00:00:00.000Z"),
  expiresAt: new Date("2099-01-01T00:00:00.000Z"),
  revoked: true,
  replacedBy: null,
  ip: null,
  userAgent: null,
  user: {
    id: "user-1",
    role: Role.USER,
    isEmailVerified: true,
    isDeleted: false,
  },
});

describe("AuthService", () => {
  it("registers a user and queues verification in one transaction", async () => {
    const repository = new TestAuthRepository();
    const user = createUser({ isEmailVerified: false });

    repository.findUserByEmail.mockResolvedValue(null);
    repository.createUser.mockResolvedValue(user);
    repository.createVerificationToken.mockResolvedValue(
      createVerificationToken()
    );
    repository.createOutboxEmail.mockResolvedValue(createOutboxEmail());
    repository.transaction.mockImplementation(async (callback) =>
      callback(repository)
    );

    const service = new AuthService(repository);

    const response = await service.register({
      name: "Test User",
      email: "test@example.com",
      password: "SecurePass123!",
    });

    expect(response.success).toBe(true);
    expect(repository.createUser).toHaveBeenCalledOnce();
    expect(repository.createVerificationToken).toHaveBeenCalledOnce();
    expect(repository.createOutboxEmail).toHaveBeenCalledOnce();
  });

  it("rejects an invalid login password", async () => {
    const repository = new TestAuthRepository();
    const user = createUser({
      hashedPassword: await hashPassword("SecurePass123!"),
    });

    repository.findUserByEmail.mockResolvedValue(user);

    const service = new AuthService(repository);

    await expect(
      service.login({
        email: "test@example.com",
        password: "WrongPass123!",
      })
    ).rejects.toMatchObject<HttpError>({
      status: 401,
      message: "Invalid email or password.",
    });
  });

  it("revokes a refresh-token family when reuse is detected", async () => {
    const repository = new TestAuthRepository();
    const revokedToken = createRevokedRefreshToken();

    repository.findRefreshToken.mockResolvedValue(revokedToken);
    repository.revokeRefreshTokenFamily.mockResolvedValue({ count: 1 });

    const service = new AuthService(repository);

    await expect(
      service.refresh("reused-refresh-token")
    ).rejects.toMatchObject<HttpError>({
      status: 401,
      message: "Invalid or expired refresh token.",
    });

    expect(repository.revokeRefreshTokenFamily).toHaveBeenCalledWith(
      revokedToken.tokenFamilyId
    );
  });

  it("uses an atomic consume operation for email verification", async () => {
    const repository = new TestAuthRepository();
    const verificationToken = createVerificationTokenWithUser();
    const verifiedUser = createUser({ isEmailVerified: true });

    repository.findVerificationToken.mockResolvedValue(verificationToken);
    repository.consumeVerificationToken.mockResolvedValue({ count: 1 });
    repository.markUserEmailVerified.mockResolvedValue(verifiedUser);
    repository.transaction.mockImplementation(async (callback) =>
      callback(repository)
    );

    const service = new AuthService(repository);

    const response = await service.verifyEmail({
      token: "verification-token",
    });

    expect(response.result.user.isEmailVerified).toBe(true);
    expect(repository.consumeVerificationToken).toHaveBeenCalledOnce();
    expect(repository.markUserEmailVerified).toHaveBeenCalledWith("user-1");
  });

  it("returns a generic response for an unknown password-reset email", async () => {
    const repository = new TestAuthRepository();

    repository.findUserByEmail.mockResolvedValue(null);

    const service = new AuthService(repository);

    const response = await service.requestPasswordReset({
      email: "missing@example.com",
    });

    expect(response).toEqual({
      success: true,
      message:
        "If an eligible account exists, a password reset email will be sent.",
      result: {
        completed: true,
      },
    });
    expect(repository.transaction).not.toHaveBeenCalled();
  });

  it("consumes a reset token and revokes existing sessions", async () => {
    const repository = new TestAuthRepository();
    const resetToken = createResetTokenWithUser();
    const user = createUser();

    repository.findResetToken.mockResolvedValue(resetToken);
    repository.consumeResetToken.mockResolvedValue({ count: 1 });
    repository.findUserById.mockResolvedValue(user);
    repository.updateUserPassword.mockResolvedValue(user);
    repository.invalidateUnusedResetTokens.mockResolvedValue({ count: 1 });
    repository.revokeAllRefreshTokens.mockResolvedValue({ count: 1 });
    repository.transaction.mockImplementation(async (callback) =>
      callback(repository)
    );

    const service = new AuthService(repository);

    const response = await service.resetPassword({
      token: "reset-token",
      password: "NewSecurePass123!",
    });

    expect(response.success).toBe(true);
    expect(repository.consumeResetToken).toHaveBeenCalledOnce();
    expect(repository.revokeAllRefreshTokens).toHaveBeenCalledWith("user-1");
  });
});

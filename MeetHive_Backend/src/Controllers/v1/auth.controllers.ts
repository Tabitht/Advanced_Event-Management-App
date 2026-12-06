/**
 * @module src/Controllers/auth.controller.ts
 * @description Class-based HTTP controller for authentication operations.
 */

import type { Request, Response, NextFunction } from "express";

import type IAuthService from "../../Interfaces/Services/auth.service.interface.js";
import type IStorageService from "../../Interfaces/Services/storage.service.interface.js";

import type { AuthRequestMetadata } from "../../DTOs/Auth/authRequest.dto.js";

import type { AuthenticationRequest } from "../../Types/user.types.js";

import { setAuthCookie, clearAuthCookie } from "../../Utils/cookies.js";

import HttpError from "../../Utils/httpError.js";
import logger from "../../Config/logger.js";

class AuthController {
  constructor(
    private readonly authService: IAuthService,
    private readonly storageService: IStorageService
  ) {}

  private getRequestMetadata(request: Request): AuthRequestMetadata {
    const metadata: AuthRequestMetadata = {};

    if (request.ip) {
      metadata.ip = request.ip;
    }

    const userAgent = request.get("user-agent");

    if (userAgent) {
      metadata.userAgent = userAgent;
    }

    return metadata;
  }

  /**
   * POST /api/v1/auth/register
   * Registers a user and optionally uploads their avatar.
   */
  register = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    let uploadedAvatar:
      | Awaited<ReturnType<IStorageService["uploadAvatar"]>>
      | undefined;

    try {
      const file = request.file;

      if (file) {
        uploadedAvatar = await this.storageService.uploadAvatar(file.buffer);
      }

      const registrationData = {
        ...request.body,
        ...(uploadedAvatar ? { avatarUrl: uploadedAvatar.secureUrl } : {}),
      };

      const result = await this.authService.register(registrationData);

      response.status(201).json(result);
    } catch (error) {
      if (uploadedAvatar) {
        try {
          await this.storageService.deleteImage(uploadedAvatar.publicId);
        } catch (cleanupError) {
          logger.error(
            {
              event: "auth.registration.avatar_cleanup_failed",
              publicId: uploadedAvatar.publicId,
              errorName:
                cleanupError instanceof Error
                  ? cleanupError.name
                  : "UnknownError",
            },
            "Unable to clean up avatar after registration failure."
          );
        }
      }

      next(error);
    }
  };

  verifyEmail = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.authService.verifyEmail(request.body);
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  resendVerificationEmail = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.authService.resendVerificationEmail(
        request.body
      );

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  login = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const metadata = this.getRequestMetadata(request);

      const serviceResponse = await this.authService.login(
        request.body,
        metadata
      );

      const { refreshToken, ...sessionResult } = serviceResponse.result;

      setAuthCookie(response, refreshToken);

      response.status(200).json({
        ...serviceResponse,
        result: sessionResult,
      });
    } catch (error) {
      next(error);
    }
  };

  refresh = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const refreshToken: unknown = request.cookies?.refreshToken;

      if (typeof refreshToken !== "string" || !refreshToken) {
        throw new HttpError(401, "Refresh token missing");
      }

      const metadata = this.getRequestMetadata(request);

      const serviceResponse = await this.authService.refresh(
        refreshToken,
        metadata
      );

      const { refreshToken: newRefreshToken, ...sessionResult } =
        serviceResponse.result;

      setAuthCookie(response, newRefreshToken);

      response.status(200).json({
        ...serviceResponse,
        result: sessionResult,
      });
    } catch (error) {
      next(error);
    }
  };

  logout = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const refreshToken: unknown = request.cookies?.refreshToken;

      const result = await this.authService.logout(
        typeof refreshToken === "string" ? refreshToken : undefined
      );

      clearAuthCookie(response);
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  logoutAll = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const authenticatedRequest = request as AuthenticationRequest;
      const userId = authenticatedRequest.user?.id;

      if (!userId) {
        throw new HttpError(401, "Not authenticated");
      }

      const result = await this.authService.logoutAll(userId);

      clearAuthCookie(response);
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  requestPasswordReset = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.authService.requestPasswordReset(request.body);
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  resetPassword = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.authService.resetPassword(request.body);
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export default AuthController;

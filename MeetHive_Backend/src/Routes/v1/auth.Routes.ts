/**
 * @module src/Routes/v1/auth.routes.ts
 * @description Authentication routes with validation, rate limiting and Swagger documentation.
 */

import { Router } from "express";

import { authController } from "../../Dependencies/index.js";

import validate from "../../Middleware/validation.middleware.js";
import { authLimiter } from "../../Middleware/rateLimiter.middleware.js";
import authenticate from "../../Middleware/authenticate.middleware.js";
import csrfProtection from "../../Middleware/csrf.middleware.js";

import {
  RegistrationSchema,
  LoginSchema,
  VerifyEmailSchema,
  ResendVerificationEmailSchema,
  RequestPasswordResetSchema,
  ResetPasswordSchema,
} from "../../ValidationSchemas/auth.Schema.js";
import { uploadAvatar } from "../../Middleware/upload.middleware.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: User registration, authentication and account security
 */
/**
 * @swagger
 * /api/v1/auth/register:
 *   post:
 *     summary: Register a new user
 *     description: Creates a user account and queues an email verification message. An avatar image is optional.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: Tabitha Imafidon
 *               email:
 *                 type: string
 *                 format: email
 *                 example: tabitha@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: SecurePass123!
 *               avatar:
 *                 type: string
 *                 format: binary
 *                 description: Optional JPEG, PNG or WebP image. Maximum 5 MB.
 *     responses:
 *       201:
 *         description: Account created successfully. Verification email queued.
 *       400:
 *         description: Invalid registration data or avatar file.
 *       409:
 *         description: Email address already registered.
 *       413:
 *         description: Avatar image exceeds the permitted size.
 *       429:
 *         description: Too many requests.
 *       502:
 *         description: Image storage provider failed.
 *       503:
 *         description: Image storage is not configured.
 */
router.post(
  "/register",
  authLimiter,
  uploadAvatar.single("avatar"),
  validate(RegistrationSchema),
  authController.register
);

/**
 * @swagger
 * /api/v1/auth/verify-email:
 *   post:
 *     summary: Verify email address
 *     description: Verifies a user's email using the token received by email.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 example: verification-token
 *     responses:
 *       200:
 *         description: Email verified successfully.
 *       400:
 *         description: Invalid, expired or already used verification token.
 *       429:
 *         description: Too many requests.
 */
router.post(
  "/verify-email",
  authLimiter,
  validate(VerifyEmailSchema),
  authController.verifyEmail
);

/**
 * @swagger
 * /api/v1/auth/resend-verification:
 *   post:
 *     summary: Resend verification email
 *     description: Requests another email verification message for an account.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: tabitha@example.com
 *     responses:
 *       200:
 *         description: Verification request processed.
 *       400:
 *         description: Invalid request data.
 *       429:
 *         description: Too many requests.
 */
router.post(
  "/resend-verification",
  authLimiter,
  validate(ResendVerificationEmailSchema),
  authController.resendVerificationEmail
);

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     summary: Log in a user
 *     description: Authenticates a user and creates a session. The refresh token is set as an HttpOnly cookie.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: tabitha@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: SecurePass123!
 *     responses:
 *       200:
 *         description: Login successful. Refresh token cookie issued.
 *         headers:
 *           Set-Cookie:
 *             description: HttpOnly refreshToken cookie.
 *             schema:
 *               type: string
 *       401:
 *         description: Invalid email or password.
 *       403:
 *         description: Email address has not been verified.
 *       429:
 *         description: Too many login attempts.
 */
router.post(
  "/login",
  csrfProtection,
  authLimiter,
  validate(LoginSchema),
  authController.login
);

/**
 * @swagger
 * /api/v1/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     description: Rotates the refresh token cookie and returns a new access token. Does not require an access token.
 *     tags: [Authentication]
 *     security:
 *       - refreshCookie: []
 *     responses:
 *       200:
 *         description: Access token refreshed successfully.
 *       401:
 *         description: Missing, invalid, expired or revoked refresh token.
 *       429:
 *         description: Too many refresh attempts.
 */
router.post("/refresh", csrfProtection, authLimiter, authController.refresh);

/**
 * @swagger
 * /api/v1/auth/logout:
 *   post:
 *     summary: Log out the current session
 *     description: Revokes the current refresh token and clears its cookie.
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout completed successfully.
 *       401:
 *         description: Authentication required.
 */
router.post("/logout", csrfProtection, authenticate, authController.logout);

/**
 * @swagger
 * /api/v1/auth/logout-all:
 *   post:
 *     summary: Log out from all sessions
 *     description: Revokes every active refresh token belonging to the authenticated user.
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All sessions revoked successfully.
 *       401:
 *         description: Authentication required.
 */
router.post("/logout-all", authenticate, authController.logoutAll);

/**
 * @swagger
 * /api/v1/auth/password-reset/request:
 *   post:
 *     summary: Request password reset
 *     description: Initiates the password-reset process. The response does not disclose whether an account exists.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: tabitha@example.com
 *     responses:
 *       200:
 *         description: Password reset request processed.
 *       400:
 *         description: Invalid email address.
 *       429:
 *         description: Too many requests.
 */
router.post(
  "/password-reset/request",
  authLimiter,
  validate(RequestPasswordResetSchema),
  authController.requestPasswordReset
);

/**
 * @swagger
 * /api/v1/auth/password-reset/confirm:
 *   post:
 *     summary: Reset password
 *     description: Changes the account password using a valid password-reset token.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - password
 *             properties:
 *               token:
 *                 type: string
 *                 example: password-reset-token
 *               password:
 *                 type: string
 *                 format: password
 *                 example: NewSecurePass123!
 *     responses:
 *       200:
 *         description: Password reset successfully. Existing refresh sessions revoked.
 *       400:
 *         description: Invalid, expired or already used reset token.
 *       429:
 *         description: Too many requests.
 */
router.post(
  "/password-reset/confirm",
  authLimiter,
  validate(ResetPasswordSchema),
  authController.resetPassword
);

export default router;

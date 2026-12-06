/**
 * @module src/Dependencies/auth.dependencies.ts
 * @description Dependency composition for authentication.
 */

import prisma from "../Config/prisma.js";

import AuthRepository from "../Repositories/auth.repository.js";
import AuthService from "../Services/auth.services.js";
import AuthController from "../Controllers/v1/auth.controllers.js";
import CloudinaryService from "../Services/cloudinary.service.js";

const authRepository = new AuthRepository(prisma);
const storageService = new CloudinaryService();
const authService = new AuthService(authRepository);

const authController = new AuthController(authService, storageService);

export { authRepository, storageService, authService, authController };

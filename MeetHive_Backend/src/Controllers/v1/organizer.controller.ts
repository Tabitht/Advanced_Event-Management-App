import type { NextFunction, Response } from "express";

import type IOrganizerService from "../../Interfaces/Services/organizer.service.interface.js";
import type { AuthenticationRequest } from "../../Types/user.types.js";
import HttpError from "../../Utils/httpError.js";

class OrganizerController {
  constructor(private readonly service: IOrganizerService) {}

  create = async (
    request: AuthenticationRequest,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = request.user?.id;

      if (!userId) {
        throw new HttpError(401, "Authentication is required");
      }

      const organizer = await this.service.create(userId, request.body);
      response.status(201).json({ success: true, data: organizer });
    } catch (error) {
      next(error);
    }
  };

  getAuthenticated = async (
    request: AuthenticationRequest,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = request.user?.id;

      if (!userId) {
        throw new HttpError(401, "Authentication is required");
      }

      const organizer = await this.service.getAuthenticated(userId);
      response.status(200).json({ success: true, data: organizer });
    } catch (error) {
      next(error);
    }
  };

  update = async (
    request: AuthenticationRequest,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = request.user?.id;
      const organizerId = request.params.organizerId;

      if (!userId) {
        throw new HttpError(401, "Authentication is required");
      }

      if (!organizerId) {
        throw new HttpError(400, "Organizer ID is required");
      }

      const organizer = await this.service.update(
        userId,
        organizerId,
        request.body
      );
      response.status(200).json({ success: true, data: organizer });
    } catch (error) {
      next(error);
    }
  };

  getById = async (
    request: AuthenticationRequest,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const organizerId = request.params.organizerId;

      if (!organizerId) {
        throw new HttpError(400, "Organizer ID is required");
      }

      const organizer = await this.service.getById(organizerId);
      response.status(200).json({ success: true, data: organizer });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (
    _request: AuthenticationRequest,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const organizers = await this.service.getAll();
      response.status(200).json({ success: true, data: organizers });
    } catch (error) {
      next(error);
    }
  };
}

export default OrganizerController;

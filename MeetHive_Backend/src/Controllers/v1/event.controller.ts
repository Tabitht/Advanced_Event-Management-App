import type { NextFunction, Response } from "express";

import type IEventService from "../../Interfaces/Services/event.service.interface.js";
import type { AuthenticationRequest } from "../../Types/user.types.js";
import HttpError from "../../Utils/httpError.js";

class EventController {
  constructor(private readonly service: IEventService) {}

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

      const event = await this.service.create(userId, request.body);
      response.status(201).json({ success: true, data: event });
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
      const eventId = request.params.eventId;

      if (!userId) {
        throw new HttpError(401, "Authentication is required");
      }

      if (!eventId) {
        throw new HttpError(400, "Event ID is required");
      }

      const event = await this.service.update(userId, eventId, request.body);
      response.status(200).json({ success: true, data: event });
    } catch (error) {
      next(error);
    }
  };

  publish = async (
    request: AuthenticationRequest,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = request.user?.id;
      const eventId = request.params.eventId;

      if (!userId) {
        throw new HttpError(401, "Authentication is required");
      }

      if (!eventId) {
        throw new HttpError(400, "Event ID is required");
      }

      const event = await this.service.publish(userId, eventId);
      response.status(200).json({ success: true, data: event });
    } catch (error) {
      next(error);
    }
  };

  archive = async (
    request: AuthenticationRequest,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = request.user?.id;
      const eventId = request.params.eventId;

      if (!userId) {
        throw new HttpError(401, "Authentication is required");
      }

      if (!eventId) {
        throw new HttpError(400, "Event ID is required");
      }

      const event = await this.service.archive(userId, eventId);
      response.status(200).json({ success: true, data: event });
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
      const eventId = request.params.eventId;

      if (!eventId) {
        throw new HttpError(400, "Event ID is required");
      }

      const event = await this.service.getById(eventId);
      response.status(200).json({ success: true, data: event });
    } catch (error) {
      next(error);
    }
  };

  list = async (
    request: AuthenticationRequest,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.service.list({
        page: Number(request.query.page ?? 1),
        limit: Number(request.query.limit ?? 20),
        ...(typeof request.query.category === "string"
          ? { category: request.query.category }
          : {}),
        ...(typeof request.query.search === "string"
          ? { search: request.query.search }
          : {}),
        sortBy: request.query.sortBy === "startAt" ? "startAt" : "createdAt",
        sortOrder: request.query.sortOrder === "asc" ? "asc" : "desc",
      });
      response.status(200).json({
        success: true,
        data: result.events,
        pagination: {
          page: Number(request.query.page ?? 1),
          limit: Number(request.query.limit ?? 20),
          total: result.total,
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export default EventController;

import type { NextFunction, Response } from "express";

import type ITicketTypeService from "../../Interfaces/Services/ticketType.service.interface.js";
import type { AuthenticationRequest } from "../../Types/user.types.js";
import HttpError from "../../Utils/httpError.js";

class TicketTypeController {
  constructor(private readonly service: ITicketTypeService) {}

  create = async (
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

      const ticketType = await this.service.create(
        userId,
        eventId,
        request.body
      );
      response.status(201).json({ success: true, data: ticketType });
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
      const ticketTypeId = request.params.ticketTypeId;

      if (!userId) {
        throw new HttpError(401, "Authentication is required");
      }

      if (!ticketTypeId) {
        throw new HttpError(400, "Ticket type ID is required");
      }

      const ticketType = await this.service.update(
        userId,
        ticketTypeId,
        request.body
      );
      response.status(200).json({ success: true, data: ticketType });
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
      const eventId = request.params.eventId;

      if (!eventId) {
        throw new HttpError(400, "Event ID is required");
      }

      const ticketTypes = await this.service.list(eventId);
      response.status(200).json({ success: true, data: ticketTypes });
    } catch (error) {
      next(error);
    }
  };
}

export default TicketTypeController;

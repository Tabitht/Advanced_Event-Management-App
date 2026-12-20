import prisma from "../Config/prisma.js";
import EventRepository from "../Repositories/event.repository.js";
import EventService from "../Services/event.service.js";
import EventController from "../Controllers/v1/event.controller.js";

const eventRepository = new EventRepository(prisma);
const eventService = new EventService(eventRepository);
const eventController = new EventController(eventService);

export { eventRepository, eventService, eventController };

import prisma from "../Config/prisma.js";
import OrganizerRepository from "../Repositories/organizer.repository.js";
import OrganizerService from "../Services/organizer.service.js";
import OrganizerController from "../Controllers/v1/organizer.controller.js";

const organizerRepository = new OrganizerRepository(prisma);
const organizerService = new OrganizerService(organizerRepository);
const organizerController = new OrganizerController(organizerService);

export { organizerRepository, organizerService, organizerController };

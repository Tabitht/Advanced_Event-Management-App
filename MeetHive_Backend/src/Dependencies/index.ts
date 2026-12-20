/**
 * @module src/Dependencies/index.ts
 * @description Central exports for application dependencies.
 */

export {
  authRepository,
  authService,
  authController,
} from "./auth.dependencies.js";

export {
  paymentIntegration,
  paymentRepository,
  paymentService,
} from "./payment.dependencies.js";

export { purchaseService } from "./purchase.dependencies.js";

export {
  organizerRepository,
  organizerService,
  organizerController,
} from "./organizer.dependencies.js";

export {
  emailIntegration,
  emailOutboxRepository,
  emailWorker,
} from "./email.dependencies.js";

export {
  eventRepository,
  eventService,
  eventController,
} from "./event.dependencies.js";

export {
  ticketTypeRepository,
  ticketTypeService,
  ticketTypeController,
} from "./ticketType.dependencies.js";

export { orderRepository, orderService } from "./order.dependencies.js";

export {
  ticketFulfillmentRepository,
  ticketFulfillmentService,
  ticketFulfillmentWorker,
} from "./ticketFulfillment.dependencies.js";

export { orderExpirationWorker } from "./orderExpiration.dependencies.js";

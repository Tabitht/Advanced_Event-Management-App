import PurchaseService from "../Services/purchase.services.js";
import { paymentService } from "./payment.dependencies.js";
import { orderService } from "./order.dependencies.js";

const purchaseService = new PurchaseService(orderService, paymentService);

export { purchaseService };

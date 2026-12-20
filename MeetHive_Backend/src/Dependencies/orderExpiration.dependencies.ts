import { orderService } from "./order.dependencies.js";
import OrderExpirationWorker from "../Workers/orderExpiration.worker.js";

const orderExpirationWorker = new OrderExpirationWorker(orderService);

export { orderExpirationWorker };

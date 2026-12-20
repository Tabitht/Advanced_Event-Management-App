import { orderService } from "./order.dependencies.js";
import OrderController from "../Controllers/v1/order.controller.js";

const orderController = new OrderController(orderService);

export { orderController };

import prisma from "../Config/prisma.js";
import OrderRepository from "../Repositories/order.repository.js";
import OrderService from "../Services/order.service.js";

const orderRepository = new OrderRepository(prisma);
const orderService = new OrderService(orderRepository);

export { orderRepository, orderService };

import PaystackIntegration from "../Integration/Payment/paystack.integration.js";
import PaymentService from "../Services/payment.services.js";
import prisma from "../Config/prisma.js";
import PaymentRepository from "../Repositories/payment.repository.js";

const paymentIntegration = new PaystackIntegration();
const paymentRepository = new PaymentRepository(prisma);
const paymentService = new PaymentService(
  paymentIntegration,
  paymentRepository
);

export { paymentIntegration, paymentRepository, paymentService };

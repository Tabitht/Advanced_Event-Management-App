import express, { Application } from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "node:path";
import swaggerUi from "swagger-ui-express";

import swaggerSpec from "./Config/swagger.js";
import { env } from "./Config/env.js";
import homePage from "./Views/homePage.js";

import httpLogger from "./Middleware/httpLogger.middleware.js";
import errorHandler from "./Middleware/errorHandler.middleware.js";
import { generalLimiter } from "./Middleware/rateLimiter.middleware.js";

import authRoutes from "./Routes/v1/auth.routes.js";
import organizationRoutes from "./Routes/v1/organizer.routes.js";
import eventRoutes from "./Routes/v1/event.routes.js";
import ticketTypeRoutes from "./Routes/v1/ticketType.routes.js";
import orderRoutes from "./Routes/v1/order.routes.js";
import purchaseRoutes from "./Routes/v1/purchase.routes.js";
import paymentWebhookRoutes from "./Routes/v1/payment.routes.js";
import healthRoutes from "./Routes/v1/health.routes.js";

const app: Application = express();

app.use(helmet());

app.use((request, response, next) => {
  if (
    request.path.startsWith("/api/v1/auth") ||
    request.path.startsWith("/api/v1/user")
  ) {
    response.setHeader("Cache-Control", "no-store");
  }
  next();
});

app.use(httpLogger);

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);

app.use(cookieParser());

// Serve landing page stylesheets.
app.use(
  "/assets",
  express.static(path.resolve(process.cwd(), "public"), {
    index: false,
    maxAge: "1d",
  })
);

// Payment webhooks must be registered before express.json()
// so their raw request bodies remain available for signature verification.
app.use(paymentWebhookRoutes);

// Parse incoming request bodies.
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));

// API documentation.
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    swaggerOptions: {
      tagsSorter: "none",
      operationsSorter: "none",
    },
  })
);

// MeetHive API landing page.
app.get("/", (_request, response) => {
  response.status(200).type("html").send(homePage);
});

app.use(generalLimiter);

// API routes.
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/organizers", organizationRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1", ticketTypeRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/events", purchaseRoutes);
app.use("/api/v1/health", healthRoutes);

app.use(errorHandler);

export default app;

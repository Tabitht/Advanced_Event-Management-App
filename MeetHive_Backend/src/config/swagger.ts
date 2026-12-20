import swaggerJsdoc from "swagger-jsdoc";
import { env } from "./env.js";

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.3",

    info: {
      title: "MeetHive API",
      version: "1.0.0",
      description:
        "API documentation for the MeetHive event management marketplace.",
    },

    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: "Local development server",
      },
    ],

    tags: [
      {
        name: "Health",
        description: "Application health, liveness and readiness checks.",
      },
      {
        name: "Authentication",
        description:
          "User registration, email verification, login, token management and account security.",
      },
      {
        name: "Organizers",
        description:
          "Organizer registration, profiles and organizer account management.",
      },
      {
        name: "Events",
        description:
          "Event creation, management, publishing and lifecycle operations.",
      },
      {
        name: "Ticket Types",
        description:
          "Event ticket types, pricing, sales configuration and inventory management.",
      },
      {
        name: "Orders",
        description:
          "Order creation, retrieval and order lifecycle management.",
      },
      {
        name: "Purchases",
        description: "Ticket purchase operations and purchase management.",
      },
      {
        name: "Payments",
        description:
          "Payment initialization, verification, webhook processing and refunds.",
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description:
            "JWT access token. Enter the access token without the Bearer prefix.",
        },

        refreshCookie: {
          type: "apiKey",
          in: "cookie",
          name: "refreshToken",
          description:
            "HttpOnly refresh token cookie. This cookie is set by the login or refresh endpoint and is sent automatically by the browser.",
        },
      },
    },
  },

  apis: ["src/Routes/**/*.ts", "src/Controllers/**/*.ts"],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

export default swaggerSpec;

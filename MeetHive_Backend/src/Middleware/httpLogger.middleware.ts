import { randomUUID } from "node:crypto";
import pinoHttp from "pino-http";
import logger from "../Config/logger.js";

const httpLogger = pinoHttp.default({
  logger,

  genReqId: (_request, response) => {
    const requestId = randomUUID();

    response.setHeader("X-Request-ID", requestId);

    return requestId;
  },

  customProps: (request) => ({
    requestId: request.id,
  }),

  redact: [
    "req.headers.authorization",
    "req.headers.cookie",
    'res.headers["set-cookie"]',
  ],

  customLogLevel: (_request, response, error) => {
    if (error || response.statusCode >= 500) return "error";
    if (response.statusCode >= 400) return "warn";

    return "info";
  },

  customSuccessMessage: (request, response) =>
    `${request.method} ${request.url} completed with status ${response.statusCode}`,

  customErrorMessage: (request, response, error) =>
    `${request.method} ${request.url} failed with status ${response.statusCode}: ${error?.message ?? "Unknown error"}`,
});

export default httpLogger;

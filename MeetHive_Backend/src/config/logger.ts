import pino from "pino";
import { env } from "./env.js";

const loggerOptions: pino.LoggerOptions = {
  level: env.NODE_ENV === "production" ? "info" : "debug",

  redact: {
    paths: [
      "password",
      "hashedPassword",
      "token",
      "refreshToken",
      "accessToken",
      "authorization",
      "req.headers.authorization",
      "req.headers.cookie",
      'res.headers["set-cookie"]',
    ],
    censor: "[REDACTED]",
  },
};

if (env.NODE_ENV === "development") {
  loggerOptions.transport = {
    target: "pino-pretty",
    options: {
      colorize: true,
      translateTime: "SYS:standard",
      ignore: "pid,hostname",
    },
  };
}

const logger = pino(loggerOptions);

export default logger;

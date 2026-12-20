/**
 * @module src/server.ts
 * @description Application entry point and process lifecycle management.
 */

import http from "node:http";

import app from "./app.js";

import { env } from "./Config/env.js";
import logger from "./Config/logger.js";

import { connectDatabase, disconnectDatabase } from "./Config/prisma.js";

import {
  emailWorker,
  ticketFulfillmentWorker,
  orderExpirationWorker,
} from "./Dependencies/index.js";

const server = http.createServer(app);

let shuttingDown = false;
let workersStarted = false;

const workers = [emailWorker, ticketFulfillmentWorker, orderExpirationWorker];

/**
 * Starts all registered background workers.
 */
const startWorkers = (): void => {
  if (workersStarted || shuttingDown) {
    return;
  }

  for (const worker of workers) {
    worker.start();
  }

  workersStarted = true;

  logger.info(
    {
      event: "workers.started",
      count: workers.length,
    },
    "All background workers started."
  );
};

/**
 * Waits for the HTTP server to begin listening.
 *
 * Unlike a surrounding try/catch around server.listen(),
 * this also catches asynchronous listener errors such as
 * EADDRINUSE.
 */
const listen = (): Promise<void> =>
  new Promise((resolve, reject) => {
    const onError = (error: Error): void => {
      server.off("listening", onListening);
      reject(error);
    };

    const onListening = (): void => {
      server.off("error", onError);
      resolve();
    };

    server.once("error", onError);
    server.once("listening", onListening);

    server.listen(env.PORT);
  });

/**
 * Stops accepting new HTTP connections and waits for existing
 * connections to finish.
 */
const closeHttpServer = (): Promise<void> => {
  if (!server.listening) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });

    // Close idle keep-alive connections where supported.
    server.closeIdleConnections();
  });
};

/**
 * Stops all workers and waits for their active executions.
 */
const stopWorkers = async (): Promise<void> => {
  if (!workersStarted) {
    return;
  }

  await Promise.all(workers.map((worker) => worker.stop()));

  workersStarted = false;

  logger.info({ event: "workers.stopped" }, "All background workers stopped.");
};

/**
 * Gracefully shuts down the application.
 */
const shutdown = async (signal: string): Promise<void> => {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  logger.info(
    {
      event: "server.shutdown.started",
      signal,
    },
    "Graceful shutdown initiated."
  );

  let shutdownFailed = false;

  try {
    // Stop accepting new HTTP connections and stop worker scheduling.
    const results = await Promise.allSettled([
      closeHttpServer(),
      stopWorkers(),
    ]);

    for (const result of results) {
      if (result.status === "rejected") {
        shutdownFailed = true;

        logger.error(
          {
            event: "server.shutdown_task_failed",
            errorName:
              result.reason instanceof Error
                ? result.reason.name
                : "UnknownError",
          },
          "An application shutdown task failed."
        );
      }
    }

    // Database disconnection happens only after application work
    // has had an opportunity to finish.
    await disconnectDatabase();

    logger.info(
      {
        event: "server.shutdown.completed",
      },
      "MeetHive shutdown completed."
    );
  } catch (error) {
    shutdownFailed = true;

    logger.fatal(
      {
        event: "server.shutdown.failed",
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
      "MeetHive shutdown failed."
    );
  } finally {
    process.exitCode = shutdownFailed ? 1 : 0;
  }
};

/**
 * Initializes the application.
 */
const startServer = async (): Promise<void> => {
  try {
    // Establish and verify database connectivity first.
    await connectDatabase();

    logger.info(
      { event: "database.connected" },
      "Database connection established."
    );

    // Do not accept requests until the database is available.
    await listen();

    logger.info(
      {
        event: "server.started",
        port: env.PORT,
        environment: env.NODE_ENV,
        urls: {
          landingPage: `http://localhost:${env.PORT}/`,
          documentation: `http://localhost:${env.PORT}/api-docs`,
          openApi: `http://localhost:${env.PORT}/api-docs.json`,
          health: `http://localhost:${env.PORT}/api/v1/health`,
          liveness: `http://localhost:${env.PORT}/api/v1/health/live`,
          readiness: `http://localhost:${env.PORT}/api/v1/health/ready`,
        },
      },
      "MeetHive server started."
    );

    // Start background processing only after successful startup.
    startWorkers();
  } catch (error) {
    logger.fatal(
      {
        event: "server.startup.failed",
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
      "MeetHive could not start."
    );

    if (server.listening) {
      await closeHttpServer().catch(() => undefined);
    }

    await disconnectDatabase().catch((disconnectError: unknown) => {
      logger.error(
        {
          event: "database.startup_disconnect_failed",
          errorName:
            disconnectError instanceof Error
              ? disconnectError.name
              : "UnknownError",
        },
        "Database cleanup after startup failure failed."
      );
    });

    process.exitCode = 1;
  }
};

process.once("SIGTERM", () => {
  void shutdown("SIGTERM");
});

process.once("SIGINT", () => {
  void shutdown("SIGINT");
});

void startServer();

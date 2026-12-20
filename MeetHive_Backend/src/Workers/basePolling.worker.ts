/**
 * @module src/Workers/basePolling.worker.ts
 * @description Shared lifecycle and execution management for polling workers.
 */

import logger from "../Config/logger.js";

type WorkerState = "STOPPED" | "RUNNING" | "STOPPING";

abstract class BasePollingWorker {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private activeExecution: Promise<void> | undefined;
  private state: WorkerState = "STOPPED";
  private intervalMs: number;

  protected constructor(
    private readonly workerName: string,
    intervalMs: number
  ) {
    this.validateInterval(intervalMs);
    this.intervalMs = intervalMs;
  }

  /**
   * Executes one unit of business work.
   * Each concrete worker must implement this method.
   */
  abstract runOnce(): Promise<void>;

  private validateInterval(intervalMs: number): void {
    if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
      throw new RangeError(
        `${this.workerName} polling interval must be a positive number.`
      );
    }
  }

  /**
   * Starts the worker and immediately executes its first cycle.
   *
   * Subsequent cycles are scheduled only after the current
   * execution has completed.
   */
  start(intervalMs = this.intervalMs): void {
    this.validateInterval(intervalMs);

    if (this.state !== "STOPPED") {
      logger.warn(
        {
          event: "worker.start_skipped",
          worker: this.workerName,
          state: this.state,
        },
        "Worker is already running or stopping."
      );

      return;
    }

    this.intervalMs = intervalMs;
    this.state = "RUNNING";

    logger.info(
      {
        event: "worker.started",
        worker: this.workerName,
        intervalMs: this.intervalMs,
      },
      "Background worker started."
    );

    void this.executeCycle();
  }

  /**
   * Executes one cycle with centralized error handling.
   */
  private executeCycle(): void {
    if (this.state !== "RUNNING" || this.activeExecution) {
      return;
    }

    this.activeExecution = Promise.resolve()
      .then(() => this.runOnce())
      .catch((error: unknown) => {
        logger.error(
          {
            event: "worker.cycle_failed",
            worker: this.workerName,
            errorName: error instanceof Error ? error.name : "UnknownError",
          },
          "Background worker execution failed."
        );
      })
      .finally(() => {
        this.activeExecution = undefined;

        if (this.state === "RUNNING") {
          this.scheduleNextCycle();
        }
      });
  }

  /**
   * Schedules the next execution after the current cycle finishes.
   */
  private scheduleNextCycle(): void {
    if (this.state !== "RUNNING") {
      return;
    }

    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.executeCycle();
    }, this.intervalMs);
  }

  /**
   * Stops future executions and waits for an active execution
   * to finish before resolving.
   */
  async stop(): Promise<void> {
    if (this.state === "STOPPED") {
      return;
    }

    if (this.state === "STOPPING") {
      await this.activeExecution;
      return;
    }

    this.state = "STOPPING";

    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }

    logger.info(
      {
        event: "worker.stopping",
        worker: this.workerName,
      },
      "Background worker stopping."
    );

    await this.activeExecution;

    this.state = "STOPPED";

    logger.info(
      {
        event: "worker.stopped",
        worker: this.workerName,
      },
      "Background worker stopped."
    );
  }

  /**
   * Exposes the current lifecycle state for diagnostics and tests.
   */
  get isRunning(): boolean {
    return this.state === "RUNNING";
  }
}

export default BasePollingWorker;

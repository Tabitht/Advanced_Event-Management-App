/**
 * @module src/Workers/email.worker.ts
 * @description Processes pending email outbox jobs.
 */

import { randomUUID } from "node:crypto";

import BasePollingWorker from "./basePolling.worker.js";

import type IEmailIntegration from "../Interfaces/Integrations/email.integration.interface.js";
import type IEmailOutboxRepository from "../Interfaces/Repositories/email.repository.interface.js";

import logger from "../Config/logger.js";
import { decryptEmailPayload } from "../Utils/emailPayloadEncryption.js";

const STALE_LOCK_MINUTES = 10;
const RETRY_BASE_SECONDS = 30;
const DEFAULT_POLL_INTERVAL_MS = 10_000;

class EmailWorker extends BasePollingWorker {
  constructor(
    private readonly repository: IEmailOutboxRepository,
    private readonly integration: IEmailIntegration
  ) {
    super("email.outbox", DEFAULT_POLL_INTERVAL_MS);
  }

  async runOnce(): Promise<void> {
    const now = new Date();

    const staleBefore = new Date(
      now.getTime() - STALE_LOCK_MINUTES * 60 * 1000
    );

    const lockToken = randomUUID();

    const job = await this.repository.claimAvailable(
      lockToken,
      now,
      staleBefore
    );

    if (!job) {
      return;
    }

    try {
      const payload = decryptEmailPayload(job.encryptedPayload);

      await this.integration.send({
        to: job.recipient,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      });

      const markedSent = await this.repository.markSent(job.id, lockToken);

      if (!markedSent) {
        logger.warn(
          {
            event: "email.outbox.lock_lost_after_delivery",
            emailId: job.id,
          },
          "Email was delivered, but its outbox record could not be marked as sent."
        );
      }
    } catch (error) {
      const attempts = job.attempts + 1;
      const retryable = attempts < job.maxAttempts;

      const backoffSeconds =
        RETRY_BASE_SECONDS * 2 ** Math.max(0, attempts - 1);

      await this.repository.markFailed(
        job.id,
        lockToken,
        attempts,
        retryable ? "PENDING" : "FAILED",
        new Date(Date.now() + backoffSeconds * 1000),
        error instanceof Error ? error.name : "UnknownError"
      );

      logger.error(
        {
          event: "email.outbox.delivery_failed",
          emailId: job.id,
          attempts,
          retryable,
          errorName: error instanceof Error ? error.name : "UnknownError",
        },
        "Email outbox delivery failed."
      );
    }
  }
}

export default EmailWorker;

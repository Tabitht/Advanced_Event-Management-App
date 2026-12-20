import prisma from "../Config/prisma.js";

import ResendIntegration from "../Integration/Email/resend.integration.js";
import EmailOutboxRepository from "../Repositories/email.repository.js";
import EmailWorker from "../Workers/email.worker.js";

const emailIntegration = new ResendIntegration();

const emailOutboxRepository = new EmailOutboxRepository(prisma);

const emailWorker = new EmailWorker(emailOutboxRepository, emailIntegration);

export { emailIntegration, emailOutboxRepository, emailWorker };

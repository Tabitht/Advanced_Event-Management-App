import { Resend } from "resend";

import type IEmailIntegration from "../../Interfaces/Integrations/email.integration.interface.js";
import { env } from "../../Config/env.js";
import HttpError from "../../Utils/httpError.js";

class ResendIntegration implements IEmailIntegration {
  async send(params: {
    to: string;
    subject: string;
    html: string;
    text: string;
  }): Promise<void> {
    if (!env.RESEND_API_KEY) {
      throw new HttpError(503, "Email provider is not configured");
    }

    const resend = new Resend(env.RESEND_API_KEY);
    const result = await resend.emails.send({
      from: "MeetHive <Meethive@resend.dev>",
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });

    if (result.error) {
      throw new HttpError(502, "Email provider rejected the request");
    }
  }
}

export default ResendIntegration;

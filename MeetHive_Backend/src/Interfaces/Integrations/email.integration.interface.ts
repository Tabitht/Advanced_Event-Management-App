interface IEmailIntegration {
  send(params: {
    to: string;
    subject: string;
    html: string;
    text: string;
  }): Promise<void>;
}

export default IEmailIntegration;

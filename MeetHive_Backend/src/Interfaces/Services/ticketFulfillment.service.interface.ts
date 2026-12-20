interface ITicketFulfillmentService {
  processOne(): Promise<void>;
}

export default ITicketFulfillmentService;

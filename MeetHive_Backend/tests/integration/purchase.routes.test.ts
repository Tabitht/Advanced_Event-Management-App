import { describe, expect, it } from "vitest";
import request from "supertest";

import app from "../../src/app.js";
import swaggerSpec from "../../src/Config/swagger.js";

describe("Purchase and order API", () => {
  it("rejects unauthenticated purchase", async () => {
    const response = await request(app)
      .post("/api/v1/events/event-1/purchase")
      .send({
        ticketTypeId: "ticket-type-1",
        quantity: 1,
        payerEmail: "buyer@example.com",
      });

    expect(response.status).toBe(401);
  });

  it("rejects unauthenticated order access", async () => {
    const response = await request(app).get("/api/v1/orders");

    expect(response.status).toBe(401);
  });

  it("rejects unauthenticated payment reconciliation", async () => {
    const response = await request(app).post(
      "/api/v1/payments/reconcile/MH-ORDER-1"
    );

    expect(response.status).toBe(401);
  });

  it("rejects invalid webhook signatures", async () => {
    const response = await request(app)
      .post("/api/v1/payments/webhook/paystack")
      .set("x-paystack-signature", "invalid")
      .set("Content-Type", "application/json")
      .send({ event: "charge.success" });

    expect(response.status).toBe(401);
  });

  it("documents purchase, order, and payment routes", () => {
    const paths = swaggerSpec.paths as Record<string, Record<string, unknown>>;

    expect(paths["/api/v1/events/{eventId}/purchase"]?.post).toBeDefined();
    expect(paths["/api/v1/orders"]?.get).toBeDefined();
    expect(paths["/api/v1/payments/reconcile/{reference}"]?.post).toBeDefined();
    expect(paths["/api/v1/payments/webhook/paystack"]?.post).toBeDefined();
  });
});

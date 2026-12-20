import { describe, expect, it } from "vitest";
import request from "supertest";

import app from "../../src/app.js";
import swaggerSpec from "../../src/Config/swagger.js";

describe("Event API", () => {
  it("rejects unauthenticated event creation", async () => {
    const response = await request(app).post("/api/v1/events").send({});

    expect(response.status).toBe(401);
  });

  it("rejects invalid event-list query parameters", async () => {
    const response = await request(app).get("/api/v1/events?limit=0");

    expect(response.status).toBe(400);
  });

  it("documents event routes in the OpenAPI specification", () => {
    const paths = swaggerSpec.paths as Record<string, Record<string, unknown>>;

    expect(paths["/api/v1/events"]?.post).toBeDefined();
    expect(paths["/api/v1/events"]?.get).toBeDefined();
    expect(paths["/api/v1/events/{eventId}"]?.put).toBeDefined();
    expect(paths["/api/v1/events/{eventId}/publish"]?.patch).toBeDefined();
  });
});

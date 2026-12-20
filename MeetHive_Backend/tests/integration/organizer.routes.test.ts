import { describe, expect, it } from "vitest";
import request from "supertest";

import app from "../../src/app.js";
import swaggerSpec from "../../src/Config/swagger.js";

describe("Organizer API", () => {
  it("rejects unauthenticated organizer creation", async () => {
    const response = await request(app)
      .post("/api/v1/organizers/me")
      .send({ name: "Test Organizer" });

    expect(response.status).toBe(401);
  });

  it("documents organizer routes in the OpenAPI specification", () => {
    const paths = swaggerSpec.paths as Record<string, Record<string, unknown>>;

    expect(paths["/api/v1/organizers/me"]?.post).toBeDefined();
    expect(paths["/api/v1/organizers/me"]?.get).toBeDefined();
    expect(paths["/api/v1/organizers/{organizerId}"]?.put).toBeDefined();
  });
});

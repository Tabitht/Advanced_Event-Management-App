import { describe, expect, it } from "vitest";
import request from "supertest";

import app from "../../src/app.js";
import swaggerSpec from "../../src/Config/swagger.js";

describe("Authentication API", () => {
  it("rejects invalid login input before database access", async () => {
    const response = await request(app).post("/api/v1/auth/login").send({
      email: "not-an-email",
      password: "short",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain("email");
  });

  it("rejects a cross-site login request", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", "https://evil.example")
      .send({
        email: "test@example.com",
        password: "SecurePass123!",
      });

    expect(response.status).toBe(403);
  });

  it("rejects refresh without a refresh-token cookie", async () => {
    const response = await request(app).post("/api/v1/auth/refresh");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Refresh token missing");
  });

  it("requires authentication for logout", async () => {
    const response = await request(app).post("/api/v1/auth/logout");

    expect(response.status).toBe(401);
  });

  it("documents authentication routes in the OpenAPI specification", () => {
    const paths = swaggerSpec.paths as Record<string, Record<string, unknown>>;

    expect(paths["/api/v1/auth/login"]?.post).toBeDefined();
    expect(paths["/api/v1/auth/refresh"]?.post).toBeDefined();
    expect(paths["/api/v1/auth/logout"]?.post).toBeDefined();
    expect(paths["/api/v1/auth/password-reset/confirm"]?.post).toBeDefined();
  });
});

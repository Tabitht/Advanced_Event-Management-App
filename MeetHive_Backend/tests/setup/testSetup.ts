import { afterAll } from "vitest";
import { env } from "../../src/config/env.js";
import prisma from "../../src/config/prisma.js";

// Tests must never run against a non-test environment.
if (env.NODE_ENV !== "test") {
  throw new Error("Unsafe test environment: NODE_ENV must be set to test.");
}

// Tests must use the dedicated MeetHive test database.
const databaseUrl = new URL(env.DATABASE_URL);
const databaseName = decodeURIComponent(
  databaseUrl.pathname.replace(/^\/+/, "")
);

if (databaseName !== "meethive_test") {
  throw new Error(
    "Unsafe database configuration: tests must use meethive_test."
  );
}

// Close Prisma connections after the test suite finishes.
afterAll(async () => {
  await prisma.$disconnect();
});

import { describe, it, expect } from "vitest";
import prisma from "../../src/Config/prisma.js";

describe("Database connection", () => {
  it("should connect to the dedicated test database", async () => {
    const result = await prisma.$queryRaw<
      Array<{ database_name: string }>
    >`SELECT current_database() AS database_name`;

    expect(result).toHaveLength(1);
    expect(result[0]?.database_name).toBe("meethive_test");
  });
});

//prisma initialization file

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Establishes a database connection and verifies that
 * PostgreSQL can successfully execute a query.
 */
export const connectDatabase = async (): Promise<void> => {
  await prisma.$connect();

  await prisma.$queryRaw`SELECT 1`;
};

/**
 * Closes the Prisma database connection.
 */
export const disconnectDatabase = async (): Promise<void> => {
  await prisma.$disconnect();
};

export default prisma;

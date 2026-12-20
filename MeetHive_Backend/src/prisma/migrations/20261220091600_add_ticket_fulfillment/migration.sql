CREATE TYPE "MeetHive_Schema"."TicketFulfillmentStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

CREATE TABLE "MeetHive_Schema"."TicketFulfillment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" "MeetHive_Schema"."TicketFulfillmentStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" TIMESTAMP(3),
    "lockToken" TEXT,
    "completedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TicketFulfillment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TicketFulfillment_orderId_key" ON "MeetHive_Schema"."TicketFulfillment"("orderId");
CREATE INDEX "TicketFulfillment_status_availableAt_idx" ON "MeetHive_Schema"."TicketFulfillment"("status", "availableAt");

ALTER TABLE "MeetHive_Schema"."TicketFulfillment"
ADD CONSTRAINT "TicketFulfillment_orderId_fkey"
FOREIGN KEY ("orderId") REFERENCES "MeetHive_Schema"."Order"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

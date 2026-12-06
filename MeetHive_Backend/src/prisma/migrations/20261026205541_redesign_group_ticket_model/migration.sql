/*
  Warnings:

  - You are about to drop the column `masterId` on the `Ticket` table. All the data in the column will be lost.
  - You are about to drop the column `eventId` on the `TicketMaster` table. All the data in the column will be lost.
  - You are about to drop the column `purchaserUserId` on the `TicketMaster` table. All the data in the column will be lost.
  - You are about to drop the column `remainingQty` on the `TicketMaster` table. All the data in the column will be lost.
  - You are about to drop the column `ticketTypeId` on the `TicketMaster` table. All the data in the column will be lost.
  - You are about to drop the column `totalQty` on the `TicketMaster` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[claimTokenHash]` on the table `Ticket` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[code]` on the table `TicketMaster` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `masterItemId` to the `Ticket` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `TicketMaster` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "MeetHive_Schema"."Subscription" DROP CONSTRAINT "Subscription_organizerId_fkey";

-- DropForeignKey
ALTER TABLE "MeetHive_Schema"."Ticket" DROP CONSTRAINT "Ticket_assignedUserId_fkey";

-- DropForeignKey
ALTER TABLE "MeetHive_Schema"."Ticket" DROP CONSTRAINT "Ticket_masterId_fkey";

-- DropForeignKey
ALTER TABLE "MeetHive_Schema"."TicketMaster" DROP CONSTRAINT "TicketMaster_orderId_fkey";

-- DropForeignKey
ALTER TABLE "MeetHive_Schema"."TicketMaster" DROP CONSTRAINT "TicketMaster_ticketTypeId_fkey";

-- DropIndex
DROP INDEX "MeetHive_Schema"."Event_organizerId_key";

-- DropIndex
DROP INDEX "MeetHive_Schema"."Ticket_email_key";

-- AlterTable
ALTER TABLE "MeetHive_Schema"."Ticket" DROP COLUMN "masterId",
ADD COLUMN     "claimExpiresAt" TIMESTAMP(3),
ADD COLUMN     "claimTokenHash" TEXT,
ADD COLUMN     "claimedAt" TIMESTAMP(3),
ADD COLUMN     "masterItemId" TEXT NOT NULL,
ALTER COLUMN "email" DROP NOT NULL,
ALTER COLUMN "assignedUserId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "MeetHive_Schema"."TicketMaster" DROP COLUMN "eventId",
DROP COLUMN "purchaserUserId",
DROP COLUMN "remainingQty",
DROP COLUMN "ticketTypeId",
DROP COLUMN "totalQty",
ADD COLUMN     "code" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "MeetHive_Schema"."TicketMasterItem" (
    "id" TEXT NOT NULL,
    "masterId" TEXT NOT NULL,
    "orderItemId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TicketMasterItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TicketMasterItem_orderItemId_key" ON "MeetHive_Schema"."TicketMasterItem"("orderItemId");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_claimTokenHash_key" ON "MeetHive_Schema"."Ticket"("claimTokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "TicketMaster_code_key" ON "MeetHive_Schema"."TicketMaster"("code");

-- AddForeignKey
ALTER TABLE "MeetHive_Schema"."ScanLog" ADD CONSTRAINT "ScanLog_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "MeetHive_Schema"."Ticket"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetHive_Schema"."ScanLog" ADD CONSTRAINT "ScanLog_masterId_fkey" FOREIGN KEY ("masterId") REFERENCES "MeetHive_Schema"."TicketMaster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetHive_Schema"."Subscription" ADD CONSTRAINT "Subscription_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "MeetHive_Schema"."Organizer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetHive_Schema"."TicketMaster" ADD CONSTRAINT "TicketMaster_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "MeetHive_Schema"."Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetHive_Schema"."TicketMasterItem" ADD CONSTRAINT "TicketMasterItem_masterId_fkey" FOREIGN KEY ("masterId") REFERENCES "MeetHive_Schema"."TicketMaster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetHive_Schema"."TicketMasterItem" ADD CONSTRAINT "TicketMasterItem_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "MeetHive_Schema"."OrderItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetHive_Schema"."Ticket" ADD CONSTRAINT "Ticket_masterItemId_fkey" FOREIGN KEY ("masterItemId") REFERENCES "MeetHive_Schema"."TicketMasterItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetHive_Schema"."Ticket" ADD CONSTRAINT "Ticket_assignedUserId_fkey" FOREIGN KEY ("assignedUserId") REFERENCES "MeetHive_Schema"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

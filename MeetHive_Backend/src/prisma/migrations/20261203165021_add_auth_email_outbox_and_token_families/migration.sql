/*
  Warnings:

  - Added the required column `tokenFamilyId` to the `RefreshToken` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "MeetHive_Schema"."OutboxEmailStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED');

-- CreateEnum
CREATE TYPE "MeetHive_Schema"."OutboxEmailType" AS ENUM ('VERIFY_EMAIL', 'RESET_PASSWORD');

-- AlterTable
-- AlterTable
ALTER TABLE "MeetHive_Schema"."RefreshToken"
ADD COLUMN "tokenFamilyId" TEXT;

-- Backfill existing refresh-token records.
UPDATE "MeetHive_Schema"."RefreshToken"
SET "tokenFamilyId" = "id"
WHERE "tokenFamilyId" IS NULL;

-- Enforce the required field after backfilling.
ALTER TABLE "MeetHive_Schema"."RefreshToken"
ALTER COLUMN "tokenFamilyId" SET NOT NULL;

-- CreateTable
CREATE TABLE "MeetHive_Schema"."OutboxEmail" (
    "id" TEXT NOT NULL,
    "deduplicationKey" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "type" "MeetHive_Schema"."OutboxEmailType" NOT NULL,
    "status" "MeetHive_Schema"."OutboxEmailStatus" NOT NULL DEFAULT 'PENDING',
    "encryptedPayload" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" TIMESTAMP(3),
    "lockToken" TEXT,
    "sentAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OutboxEmail_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OutboxEmail_deduplicationKey_key" ON "MeetHive_Schema"."OutboxEmail"("deduplicationKey");

-- CreateIndex
CREATE INDEX "OutboxEmail_status_availableAt_idx" ON "MeetHive_Schema"."OutboxEmail"("status", "availableAt");

-- CreateIndex
CREATE INDEX "OutboxEmail_status_lockedAt_idx" ON "MeetHive_Schema"."OutboxEmail"("status", "lockedAt");

-- CreateIndex
CREATE INDEX "RefreshToken_userId_revoked_idx" ON "MeetHive_Schema"."RefreshToken"("userId", "revoked");

-- CreateIndex
CREATE INDEX "RefreshToken_tokenFamilyId_revoked_idx" ON "MeetHive_Schema"."RefreshToken"("tokenFamilyId", "revoked");
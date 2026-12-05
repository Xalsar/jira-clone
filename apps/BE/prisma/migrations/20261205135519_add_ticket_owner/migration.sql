-- DropIndex
DROP INDEX "Ticket_status_position_idx";

-- AlterTable: add as nullable first so existing rows can be backfilled.
ALTER TABLE "Ticket" ADD COLUMN     "ownerId" TEXT;

-- Backfill: assign pre-existing (unowned) tickets to the oldest user.
UPDATE "Ticket"
SET "ownerId" = (SELECT "id" FROM "user" ORDER BY "createdAt" ASC, "id" ASC LIMIT 1)
WHERE "ownerId" IS NULL;

-- Tickets that still have no owner (no users exist) cannot satisfy the constraint.
DELETE FROM "Ticket" WHERE "ownerId" IS NULL;

-- Every ticket must have an owner.
ALTER TABLE "Ticket" ALTER COLUMN "ownerId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Ticket_ownerId_status_position_idx" ON "Ticket"("ownerId", "status", "position");

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

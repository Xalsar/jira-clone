-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN "position" TEXT;

-- Backfill existing tickets with valid base-36 fractional-indexing keys per status
-- ("k000", "k001", ... where head "k" has integer length 4 in base-36 digits 0-9a-z)
WITH ranked AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (PARTITION BY "status" ORDER BY "createdAt" ASC, "id" ASC) - 1 AS rn
  FROM "Ticket"
)
UPDATE "Ticket" AS t
SET "position" = 'k' || LPAD(ranked.rn::TEXT, 3, '0')
FROM ranked
WHERE t."id" = ranked."id";

ALTER TABLE "Ticket" ALTER COLUMN "position" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Ticket_status_position_idx" ON "Ticket"("status", "position");

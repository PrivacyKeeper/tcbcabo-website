-- Tournament table for /tournaments (captain-editable tournament list).
-- Paste into the Supabase SQL editor (project mtvpuzqvsximlnzwjhrb) and click Run.
-- Safe to run more than once. Until this runs, /tournaments shows the built-in
-- 2027 list and captains can still mark TCB / Cash Flow as fishing (that uses the
-- existing "BlockedDate" table); only adding/editing tournaments needs this table.
-- The table starts empty; the built-in list is copied in automatically the first
-- time a captain adds or edits a tournament.

CREATE TABLE IF NOT EXISTS "Tournament" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "organizer" TEXT,
    "location" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "fishingStart" DATE,
    "fishingEnd" DATE,
    "flexibleDays" INTEGER,
    "description" TEXT,
    "sourceUrl" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Tournament_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Tournament_slug_key" ON "Tournament"("slug");
CREATE INDEX IF NOT EXISTS "Tournament_active_startDate_idx" ON "Tournament"("active", "startDate");

-- AreaFleetReport table for the "Fishing Reports Around Cabo" section on /fishing-report.
-- One row per day: a short, general Gemini summary of public fleet reports from
-- around Los Cabos. These are AREA FLEET reports, not TCB catches.
-- Written by the daily cron job (/api/cron/area-fleet-reports). Safe to run more than once.
-- RLS is enabled with no policies (same as "Tournament"): only the server
-- (Prisma / service role) can read or write it; the public anon key cannot.

CREATE TABLE IF NOT EXISTS "AreaFleetReport" (
    "id" TEXT NOT NULL,
    "reportDate" DATE NOT NULL,
    "summary" TEXT NOT NULL,
    "species" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "waterTemp" TEXT,
    "sourceCount" INTEGER NOT NULL DEFAULT 0,
    "sourcesFrom" DATE,
    "sourcesTo" DATE,
    "sourceFingerprint" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AreaFleetReport_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AreaFleetReport_reportDate_key" ON "AreaFleetReport"("reportDate");

ALTER TABLE "AreaFleetReport" ENABLE ROW LEVEL SECURITY;

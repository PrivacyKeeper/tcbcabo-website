-- CreateTable
CREATE TABLE "DailyConditionsReport" (
    "id" TEXT NOT NULL,
    "reportDate" DATE NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "outlook" TEXT,
    "conditions" TEXT,
    "waterTemp" TEXT,
    "wind" TEXT,
    "seas" TEXT,
    "sunrise" TEXT,
    "sunset" TEXT,
    "tides" TEXT,
    "inSeason" TEXT[],
    "laPazSummary" TEXT,
    "crewNotes" TEXT,
    "data" JSONB,
    "source" TEXT NOT NULL DEFAULT 'Open-Meteo',
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyConditionsReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DailyConditionsReport_reportDate_key" ON "DailyConditionsReport"("reportDate");

-- CreateIndex
CREATE INDEX "DailyConditionsReport_published_reportDate_idx" ON "DailyConditionsReport"("published", "reportDate" DESC);
